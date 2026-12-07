import { VERSUS_SETTINGS } from '@blubbio/game';
import { APP_VERSION, MODE_VARIANTS, type ModeSettings } from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

describe('GET /health', () => {
  describe.skipIf(!hasTestDatabase)('with the app running', () => {
    const api = useTestApi();

    it('answers without a session, with the version', async () => {
      const reply = await call(api(), 'GET', '/health');
      expect(reply).toEqual({
        status: 200,
        body: { status: 'ok', version: APP_VERSION },
        refreshCookie: null,
      });
    });
  });
});

async function current(api: TestApi, token: string): Promise<ModeSettings> {
  return (await call<ModeSettings>(api, 'GET', '/game-settings/versus/ranked', { token })).body;
}

describe.skipIf(!hasTestDatabase)('game settings', () => {
  const api = useTestApi();

  describe('GET /game-settings/:mode/:variant', () => {
    it('gives every variant of every mode, to guests too', async () => {
      const kim = await guest(api());
      for (const [mode, variants] of Object.entries(MODE_VARIANTS)) {
        for (const variant of variants) {
          const reply = await call<ModeSettings>(
            api(),
            'GET',
            `/game-settings/${mode}/${variant}`,
            {
              token: kim.accessToken,
            },
          );
          expect(reply.status, `${mode} ${variant}`).toBe(200);
          expect(reply.body).toMatchObject({ mode, variant, id: expect.any(Number) });
        }
      }
    });

    it('answers without a session, for the wiki', async () => {
      const reply = await call<ModeSettings>(api(), 'GET', '/game-settings/sprint/standard');
      expect(reply.status).toBe(200);
      expect(reply.body).toMatchObject({ mode: 'sprint', variant: 'standard' });
    });

    it.each([
      ['an unknown mode', '/game-settings/chess/standard'],
      ['an unknown variant', '/game-settings/sprint/hard'],
      ["another mode's variant", '/game-settings/sprint/rising'],
    ])('refuses %s', async (_case, path) => {
      const kim = await guest(api());
      expect((await call(api(), 'GET', path, { token: kim.accessToken })).status).toBe(400);
    });
  });

  describe('GET /admin/game-settings', () => {
    it('lists the current settings of every variant', async () => {
      const boss = await admin(api());
      const reply = await call<ModeSettings[]>(api(), 'GET', '/admin/game-settings', {
        token: boss.token,
      });
      expect(reply.status).toBe(200);
      const listed = reply.body.map(({ mode, variant }) => `${mode}:${variant}`).toSorted();
      const expected = Object.entries(MODE_VARIANTS)
        .flatMap(([mode, variants]) => variants.map((variant) => `${mode}:${variant}`))
        .toSorted();
      expect(listed).toEqual(expected);
    });
  });

  describe('PUT /admin/game-settings/:mode/:variant', () => {
    it('saves a new version that games start from, and names who saved it', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const settings = {
        ...before.settings,
        prefillRows: before.settings.prefillRows === 7 ? 6 : 7,
      };
      const reply = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus/ranked', {
        token: boss.token,
        body: { settings },
      });
      expect(reply.status).toBe(200);
      expect(reply.body.id).toBeGreaterThan(before.id);
      expect(reply.body).toMatchObject({ mode: 'versus', variant: 'ranked', savedBy: 'Boss' });
      expect(await current(api(), boss.token)).toEqual(reply.body);
    });

    it('keeps the version when nothing changed', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const reply = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus/ranked', {
        token: boss.token,
        body: { settings: before.settings },
      });
      expect(reply.body.id).toBe(before.id);
    });

    it('changes only the variant it was saved for', async () => {
      const boss = await admin(api());
      const sprint = (
        await call<ModeSettings>(api(), 'GET', '/game-settings/sprint/standard', {
          token: boss.token,
        })
      ).body;
      const before = await current(api(), boss.token);
      await call(api(), 'PUT', '/admin/game-settings/versus/ranked', {
        token: boss.token,
        body: {
          settings: {
            ...before.settings,
            prefillRows: before.settings.prefillRows === 7 ? 6 : 7,
          },
        },
      });
      const after = await call<ModeSettings>(api(), 'GET', '/game-settings/sprint/standard', {
        token: boss.token,
      });
      expect(after.body).toEqual(sprint);
    });

    it.each([
      ['no settings', {}],
      ['settings that are no object', { settings: 'fast' }],
      ['settings without their rules', { settings: { ...VERSUS_SETTINGS, rules: undefined } }],
      [
        'a value out of its limits',
        { settings: { ...VERSUS_SETTINGS, rules: { ...VERSUS_SETTINGS.rules, columns: 1000 } } },
      ],
    ])('refuses %s, and keeps the current version', async (_case, body) => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const reply = await call(api(), 'PUT', '/admin/game-settings/versus/ranked', {
        token: boss.token,
        body,
      });
      expect(reply.status).toBe(400);
      expect(await current(api(), boss.token)).toEqual(before);
    });

    it('refuses an unknown mode or a variant of another mode', async () => {
      const boss = await admin(api());
      for (const path of [
        '/admin/game-settings/chess/standard',
        '/admin/game-settings/versus/standard',
      ]) {
        const reply = await call(api(), 'PUT', path, {
          token: boss.token,
          body: { settings: VERSUS_SETTINGS },
        });
        expect(reply.status, path).toBe(400);
      }
    });

    it('is for admins: a player gets nowhere', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'PUT', '/admin/game-settings/versus/ranked', {
        token: ann.token,
        body: { settings: VERSUS_SETTINGS },
      });
      expect(reply.status).toBe(403);
    });
  });

  describe('PUT /admin/game-settings/global', () => {
    it('saves the global settings into every variant, and nothing else', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const hold = before.settings.hold === 'off' ? 'once' : 'off';
      const changed = { ...before.settings, hold, prefillRows: before.settings.prefillRows + 1 };
      const reply = await call<ModeSettings[]>(api(), 'PUT', '/admin/game-settings/global', {
        token: boss.token,
        body: { settings: changed },
      });
      expect(reply.status).toBe(200);
      expect(reply.body.map(({ settings }) => settings.hold)).toEqual(reply.body.map(() => hold));
      expect((await current(api(), boss.token)).settings.prefillRows).toBe(
        before.settings.prefillRows,
      );
    });

    it("refuses settings a variant can't play, and saves none", async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const rules = { ...before.settings.rules, bagSize: 1 };
      const reply = await call(api(), 'PUT', '/admin/game-settings/global', {
        token: boss.token,
        body: {
          settings: {
            ...before.settings,
            rules,
            burning: { ...before.settings.burning, perBag: 2 },
          },
        },
      });
      expect(reply.status).toBe(400);
      expect(await current(api(), boss.token)).toEqual(before);
    });

    it('refuses settings without their rules', async () => {
      const boss = await admin(api());
      const reply = await call(api(), 'PUT', '/admin/game-settings/global', {
        token: boss.token,
        body: { settings: { hold: 'off' } },
      });
      expect(reply.status).toBe(400);
    });
  });
});
