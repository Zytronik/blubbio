import {
  type Account,
  DEFAULT_SETTINGS,
  PROFILE_IMAGE_MAX_BYTES,
  type PlayerSettings,
  type PublicProfile,
  type UsernameAvailability,
} from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 ')]);
const GIF = Buffer.from('GIF89a\0\0');

function imageForm(data: Buffer, field = 'file', type = 'image/png'): FormData {
  const form = new FormData();
  form.append(field, new Blob([new Uint8Array(data)], { type }), 'picture');
  return form;
}

async function deleteAccount(api: TestApi, id: string): Promise<void> {
  await api.dataSource.query('DELETE FROM "users" WHERE "id" = $1', [id]);
}

describe.skipIf(!hasTestDatabase)('users', () => {
  const api = useTestApi();

  describe('GET /users/username-available', () => {
    it('says whether a name is free, in any letter case, and how it would be written', async () => {
      await register(api(), 'Ann');
      const taken = await call<UsernameAvailability>(
        api(),
        'GET',
        '/users/username-available?username=%20aNN%20',
      );
      expect(taken).toMatchObject({ status: 200, body: { username: 'aNN', available: false } });
      const free = await call<UsernameAvailability>(
        api(),
        'GET',
        '/users/username-available?username=Ben',
      );
      expect(free.body).toEqual({ username: 'Ben', available: true });
    });

    it.each([[''], ['A'], ['A'.repeat(16)], ['Ann%20Lee'], ['Guest-Ann']])(
      'refuses "%s"',
      async (username) => {
        const reply = await call(api(), 'GET', `/users/username-available?username=${username}`);
        expect(reply.status).toBe(400);
      },
    );

    it('refuses a request without a name', async () => {
      expect((await call(api(), 'GET', '/users/username-available')).status).toBe(400);
    });
  });

  describe('GET /users/me', () => {
    it('gives the account, without the password', async () => {
      const ann = await register(api(), 'Ann', 'ann@example.com');
      const reply = await call<Account>(api(), 'GET', '/users/me', { token: ann.token });
      expect(reply.status).toBe(200);
      expect(reply.body).toEqual({
        id: ann.user.id,
        username: 'Ann',
        email: 'ann@example.com',
        createdAt: expect.any(String),
        avatarUrl: null,
        bannerUrl: null,
      });
      expect(JSON.stringify(reply.body)).not.toMatch(/password/i);
    });

    it('says when the account has gone while the token still lives', async () => {
      const ann = await register(api(), 'Ann');
      await deleteAccount(api(), ann.user.id);
      expect((await call(api(), 'GET', '/users/me', { token: ann.token })).status).toBe(404);
    });
  });

  describe.each(['avatar', 'banner'] as const)('%s', (kind) => {
    const urlField = kind === 'avatar' ? 'avatarUrl' : 'bannerUrl';

    describe(`PUT /users/me/${kind}`, () => {
      it.each([
        ['PNG', PNG],
        ['JPEG', JPEG],
        ['WebP', WEBP],
      ])('takes a %s and stores it', async (_type, data) => {
        const ann = await register(api(), 'Ann');
        const reply = await call<Account>(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(data),
        });
        expect(reply.status).toBe(200);
        expect(reply.body[urlField]).toMatch(
          new RegExp(`^https://blob.test/${kind}s/${ann.user.id}`),
        );
        expect(api().uploads.files.size).toBe(1);
      });

      it('replaces the one before, and removes it from storage', async () => {
        const ann = await register(api(), 'Ann');
        const first = await call<Account>(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(PNG),
        });
        const second = await call<Account>(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(JPEG),
        });
        expect(second.body[urlField]).not.toBe(first.body[urlField]);
        expect(api().uploads.removed).toEqual([first.body[urlField]]);
      });

      it('goes by what the file is, not what it claims to be', async () => {
        const ann = await register(api(), 'Ann');
        const reply = await call(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(GIF, 'file', 'image/png'),
        });
        expect(reply.status).toBe(400);
        expect(api().uploads.files.size).toBe(0);
      });

      it('refuses a request without a file, or with it under another name', async () => {
        const ann = await register(api(), 'Ann');
        const none = await call(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: new FormData(),
        });
        expect(none.status).toBe(400);
        const elsewhere = await call(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(PNG, 'picture'),
        });
        expect(elsewhere.status).toBe(400);
      });

      it('refuses a file over the size limit before storing anything', async () => {
        const ann = await register(api(), 'Ann');
        const big = Buffer.concat([PNG, Buffer.alloc(PROFILE_IMAGE_MAX_BYTES)]);
        const reply = await call(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(big),
        });
        expect([400, 413]).toContain(reply.status);
        expect(api().uploads.files.size).toBe(0);
      });
    });

    describe(`DELETE /users/me/${kind}`, () => {
      it('removes the picture and the stored file', async () => {
        const ann = await register(api(), 'Ann');
        const set = await call<Account>(api(), 'PUT', `/users/me/${kind}`, {
          token: ann.token,
          form: imageForm(PNG),
        });
        const reply = await call<Account>(api(), 'DELETE', `/users/me/${kind}`, {
          token: ann.token,
        });
        expect(reply).toMatchObject({ status: 200, body: { [urlField]: null } });
        expect(api().uploads.removed).toEqual([set.body[urlField]]);
      });

      it('is fine without a picture', async () => {
        const ann = await register(api(), 'Ann');
        const reply = await call<Account>(api(), 'DELETE', `/users/me/${kind}`, {
          token: ann.token,
        });
        expect(reply).toMatchObject({ status: 200, body: { [urlField]: null } });
        expect(api().uploads.removed).toEqual([]);
      });
    });
  });

  describe('GET /profiles/:username', () => {
    it('shows a player to guests and players, found in any letter case', async () => {
      await register(api(), 'Ann');
      const kim = await guest(api(), 'Kim');
      const reply = await call<PublicProfile>(api(), 'GET', '/profiles/aNN', {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(200);
      expect(reply.body).toMatchObject({
        username: 'Ann',
        isAdmin: false,
        avatarUrl: null,
        bannerUrl: null,
        joinedAt: expect.any(String),
        ranked: null,
      });
      expect(JSON.stringify(reply.body)).not.toMatch(/email|password/i);
    });

    it('tells everyone who is an admin', async () => {
      await admin(api(), 'Boss');
      const kim = await guest(api(), 'Kim');
      const reply = await call<PublicProfile>(api(), 'GET', '/profiles/Boss', {
        token: kim.accessToken,
      });
      expect(reply).toMatchObject({ status: 200, body: { isAdmin: true } });
    });

    it('has no profile for unknown players or guests', async () => {
      const ann = await register(api(), 'Ann');
      for (const name of ['Nobody', 'Guest-Kim', '%20']) {
        const reply = await call(api(), 'GET', `/profiles/${name}`, { token: ann.token });
        expect(reply.status, name).toBe(404);
      }
    });
  });

  describe('GET /users/me/settings', () => {
    it('gives the defaults until something is saved', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call<PlayerSettings>(api(), 'GET', '/users/me/settings', {
        token: ann.token,
      });
      expect(reply).toMatchObject({ status: 200, body: DEFAULT_SETTINGS });
    });

    it('fills in what older saved settings lack', async () => {
      const ann = await register(api(), 'Ann');
      await api().dataSource.query(`UPDATE "users" SET "settings" = '{"audio":{"music":10}}'`);
      const reply = await call<PlayerSettings>(api(), 'GET', '/users/me/settings', {
        token: ann.token,
      });
      expect(reply.status).toBe(200);
      expect(reply.body.controls).toEqual(DEFAULT_SETTINGS.controls);
    });

    it('says when the account has gone', async () => {
      const ann = await register(api(), 'Ann');
      await deleteAccount(api(), ann.user.id);
      const reply = await call(api(), 'GET', '/users/me/settings', { token: ann.token });
      expect(reply.status).toBe(404);
    });
  });

  describe('PUT /users/me/settings', () => {
    const changed: PlayerSettings = {
      ...DEFAULT_SETTINGS,
      audio: { music: 0, sfx: 100 },
      notifications: { friendsOnline: false },
      controls: { ...DEFAULT_SETTINGS.controls, shoot: ['Space', 'KeyX'] },
      bubbles: { own: true, hue: 200, colorfulness: 60 },
    };

    it('saves them for this player only', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const saved = await call(api(), 'PUT', '/users/me/settings', {
        token: ann.token,
        body: changed,
      });
      expect(saved).toMatchObject({ status: 200, body: changed });
      const read = await call(api(), 'GET', '/users/me/settings', { token: ann.token });
      expect(read.body).toEqual(changed);
      const other = await call(api(), 'GET', '/users/me/settings', { token: ben.token });
      expect(other.body).toEqual(DEFAULT_SETTINGS);
    });

    it('keeps classic colors for a client that sends none', async () => {
      const ann = await register(api(), 'Ann');
      const { bubbles: _bubbles, ...older } = DEFAULT_SETTINGS;
      const saved = await call(api(), 'PUT', '/users/me/settings', {
        token: ann.token,
        body: older,
      });
      expect(saved).toMatchObject({ status: 200, body: { bubbles: DEFAULT_SETTINGS.bubbles } });
    });

    it.each([
      ['a volume over 100', { audio: { music: 101, sfx: 0 } }],
      ['a volume below 0', { audio: { music: -1, sfx: 0 } }],
      ['a volume that is no whole number', { audio: { music: 1.5, sfx: 0 } }],
      ['one key for two actions', { controls: { ...DEFAULT_SETTINGS.controls, hold: ['Space'] } }],
      ['a made-up key', { controls: { ...DEFAULT_SETTINGS.controls, shoot: ['Space bar'] } }],
      [
        'an action without its list',
        { controls: { ...DEFAULT_SETTINGS.controls, shoot: 'Space' } },
      ],
      ['notifications that are no yes or no', { notifications: { friendsOnline: 'yes' } }],
      ['missing audio', { audio: undefined }],
      ['a hue past 359', { bubbles: { own: true, hue: 360, colorfulness: 50 } }],
      [
        'colorfulness that is no whole number',
        { bubbles: { own: true, hue: 10, colorfulness: 0.5 } },
      ],
      ['bubble colors without own', { bubbles: { hue: 10, colorfulness: 50 } }],
      ['bubble colors as null', { bubbles: null }],
      ['an unknown field', { theme: 'dark' }],
    ])('refuses %s and keeps what was saved', async (_case, change) => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'PUT', '/users/me/settings', {
        token: ann.token,
        body: { ...DEFAULT_SETTINGS, ...change },
      });
      expect(reply.status).toBe(400);
      const read = await call(api(), 'GET', '/users/me/settings', { token: ann.token });
      expect(read.body).toEqual(DEFAULT_SETTINGS);
    });

    it('says when the account has gone', async () => {
      const ann = await register(api(), 'Ann');
      await deleteAccount(api(), ann.user.id);
      const reply = await call(api(), 'PUT', '/users/me/settings', {
        token: ann.token,
        body: DEFAULT_SETTINGS,
      });
      expect(reply.status).toBe(404);
    });
  });
});
