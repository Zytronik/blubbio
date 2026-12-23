import { VERSUS_SETTINGS } from '@blubbio/game';
import { API_PREFIX, APP_VERSION, GAME_MODES, type ModeSettings } from '@blubbio/shared';
import type { EntityManager } from 'typeorm';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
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

    it('sends the security headers and hides the framework', async () => {
      const { headers } = await fetch(`${api().url}/${API_PREFIX}/health`);
      expect(headers.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
      expect(headers.get('x-content-type-options')).toBe('nosniff');
      expect(headers.get('x-frame-options')).toBe('SAMEORIGIN');
      expect(headers.get('referrer-policy')).toBe('no-referrer');
      expect(headers.get('x-powered-by')).toBeNull();
    });
  });
});

async function versionIds(api: TestApi, token: string): Promise<number[]> {
  const all = await call<ModeSettings[]>(api, 'GET', '/admin/game-settings', { token });
  return all.body.map(({ id }) => id);
}

async function current(api: TestApi, token: string): Promise<ModeSettings> {
  return (await call<ModeSettings>(api, 'GET', '/game-settings/versus', { token })).body;
}

async function newestVersion(api: TestApi): Promise<number> {
  const rows = await api.dataSource.query<{ newest: number }[]>(
    `SELECT MAX("id") AS "newest" FROM "mode_settings" WHERE "mode" = 'versus'`,
  );
  return rows[0].newest;
}

describe.skipIf(!hasTestDatabase)('game settings', () => {
  const api = useTestApi();

  describe('GET /game-settings/:mode', () => {
    it('gives every mode, to guests too', async () => {
      const kim = await guest(api());
      for (const mode of GAME_MODES) {
        const reply = await call<ModeSettings>(api(), 'GET', `/game-settings/${mode}`, {
          token: kim.accessToken,
        });
        expect(reply.status, mode).toBe(200);
        expect(reply.body).toMatchObject({ mode, id: expect.any(Number) });
      }
    });

    it('answers without a session, for the wiki', async () => {
      const reply = await call<ModeSettings>(api(), 'GET', '/game-settings/sprint');
      expect(reply.status).toBe(200);
      expect(reply.body).toMatchObject({ mode: 'sprint' });
    });

    it('refuses an unknown mode', async () => {
      const kim = await guest(api());
      const reply = await call(api(), 'GET', '/game-settings/chess', { token: kim.accessToken });
      expect(reply.status).toBe(400);
    });
  });

  describe('GET /admin/game-settings', () => {
    it('lists the current settings of every mode', async () => {
      const boss = await admin(api());
      const reply = await call<ModeSettings[]>(api(), 'GET', '/admin/game-settings', {
        token: boss.token,
      });
      expect(reply.status).toBe(200);
      expect(reply.body.map(({ mode }) => mode)).toEqual(GAME_MODES);
    });
  });

  describe('PUT /admin/game-settings/:mode', () => {
    it('saves a new version that games start from, and names who saved it', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const settings = {
        ...before.settings,
        prefillRows: before.settings.prefillRows === 7 ? 6 : 7,
      };
      const reply = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: { settings, basedOn: [before.id] },
      });
      expect(reply.status).toBe(200);
      expect(reply.body.id).toBeGreaterThan(before.id);
      expect(reply.body).toMatchObject({ mode: 'versus', savedBy: 'Boss' });
      expect(await current(api(), boss.token)).toEqual(reply.body);
    });

    it('keeps the version when nothing changed', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const reply = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: { settings: before.settings, basedOn: [before.id] },
      });
      expect(reply.body.id).toBe(before.id);
    });

    it('changes only the mode it was saved for', async () => {
      const boss = await admin(api());
      const sprint = (
        await call<ModeSettings>(api(), 'GET', '/game-settings/sprint', {
          token: boss.token,
        })
      ).body;
      const before = await current(api(), boss.token);
      await call(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: {
          settings: {
            ...before.settings,
            prefillRows: before.settings.prefillRows === 7 ? 6 : 7,
          },
          basedOn: [before.id],
        },
      });
      const after = await call<ModeSettings>(api(), 'GET', '/game-settings/sprint', {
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
      const reply = await call(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: { basedOn: [before.id], ...body },
      });
      expect(reply.status).toBe(400);
      expect(await current(api(), boss.token)).toEqual(before);
    });

    it('refuses a save over a version saved since, and keeps that version', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const edit = (prefillRows: number): ModeSettings['settings'] => ({
        ...before.settings,
        prefillRows,
      });
      const first = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: { settings: edit(before.settings.prefillRows === 7 ? 6 : 7), basedOn: [before.id] },
      });
      expect(first.status).toBe(200);
      const stale = await call(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: { settings: edit(5), basedOn: [before.id] },
      });
      expect(stale.status).toBe(409);
      expect(await current(api(), boss.token)).toEqual(first.body);
    });

    it('refuses the second of two saves of the same version, saved at the same time', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const put = (prefillRows: number): Promise<{ status: number; body: ModeSettings }> =>
        call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus', {
          token: boss.token,
          body: { settings: { ...before.settings, prefillRows }, basedOn: [before.id] },
        });
      const { manager } = api().dataSource;
      const run = manager.transaction.bind(manager);
      const hold = async (
        saving: (manager: EntityManager) => Promise<unknown>,
      ): Promise<unknown> => {
        await vi.waitFor(() => expect(held).toHaveBeenCalledTimes(2), { timeout: 10_000 });
        return run(saving);
      };
      const held = vi.spyOn(manager, 'transaction').mockImplementationOnce(hold as never);
      onTestFinished(() => held.mockRestore());
      const [mine, theirs] = [5, 6, 7].filter((rows) => rows !== before.settings.prefillRows);
      const [first, second] = await Promise.all([put(mine), put(theirs)]);
      expect([first.status, second.status].toSorted()).toEqual([200, 409]);
      expect((await current(api(), boss.token)).id).toBe(await newestVersion(api()));
    });

    it('refuses an unknown mode', async () => {
      const boss = await admin(api());
      const reply = await call(api(), 'PUT', '/admin/game-settings/chess', {
        token: boss.token,
        body: { settings: VERSUS_SETTINGS },
      });
      expect(reply.status).toBe(400);
    });

    it('is for admins: a player gets nowhere', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'PUT', '/admin/game-settings/versus', {
        token: ann.token,
        body: { settings: VERSUS_SETTINGS },
      });
      expect(reply.status).toBe(403);
    });
  });

  describe('PUT /admin/game-settings/global', () => {
    it('saves the global settings into every mode, and nothing else', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const hold = before.settings.hold === 'off' ? 'once' : 'off';
      const changed = { ...before.settings, hold, prefillRows: before.settings.prefillRows + 1 };
      const reply = await call<ModeSettings[]>(api(), 'PUT', '/admin/game-settings/global', {
        token: boss.token,
        body: { settings: changed, basedOn: await versionIds(api(), boss.token) },
      });
      expect(reply.status).toBe(200);
      expect(reply.body.map(({ settings }) => settings.hold)).toEqual(reply.body.map(() => hold));
      expect((await current(api(), boss.token)).settings.prefillRows).toBe(
        before.settings.prefillRows,
      );
    });

    it("refuses settings a mode can't play, and saves none", async () => {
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
          basedOn: await versionIds(api(), boss.token),
        },
      });
      expect(reply.status).toBe(400);
      expect(await current(api(), boss.token)).toEqual(before);
    });

    it('refuses settings without their rules', async () => {
      const boss = await admin(api());
      const reply = await call(api(), 'PUT', '/admin/game-settings/global', {
        token: boss.token,
        body: { settings: { hold: 'off' }, basedOn: await versionIds(api(), boss.token) },
      });
      expect(reply.status).toBe(400);
    });

    it('refuses a save when a mode was saved since, and saves none', async () => {
      const boss = await admin(api());
      const before = await current(api(), boss.token);
      const loaded = await versionIds(api(), boss.token);
      const saved = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: {
          settings: { ...before.settings, prefillRows: before.settings.prefillRows === 7 ? 6 : 7 },
          basedOn: [before.id],
        },
      });
      const hold = before.settings.hold === 'off' ? 'once' : 'off';
      const reply = await call(api(), 'PUT', '/admin/game-settings/global', {
        token: boss.token,
        body: { settings: { ...before.settings, hold }, basedOn: loaded },
      });
      expect(reply.status).toBe(409);
      expect(await current(api(), boss.token)).toEqual(saved.body);
    });
  });
});
