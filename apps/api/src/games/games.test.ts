import { GAME_RULES_VERSION } from '@blubbio/game';
import {
  type ChannelStats,
  DEFAULT_SETTINGS,
  type GameRecord,
  type GameReplay,
  type GameSubmission,
  MAX_SOLO_DURATION_MS,
  type ModeSettings,
  type NewsItem,
  type ProfileGamesPage,
  type ProfileRecords,
  type Season,
  type SoloLeaderboard,
  type SoloMode,
} from '@blubbio/shared';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { type Account, admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';
import { SoloBestEntity } from './solo-best.entity';

async function settingsOf(api: TestApi, token: string, mode: SoloMode): Promise<ModeSettings> {
  return (await call<ModeSettings>(api, 'GET', `/game-settings/${mode}`, { token })).body;
}

async function survivalRun(api: TestApi, account: Account, seed = 1): Promise<GameSubmission> {
  const settings = await settingsOf(api, account.token, 'survival');
  return {
    mode: 'survival',
    settingsId: settings.id,
    rulesVersion: GAME_RULES_VERSION,
    seed,
    handling: DEFAULT_SETTINGS.handling,
    headStart: 0,
    inputs: [],
    duration: MAX_SOLO_DURATION_MS,
  };
}

async function submit(
  api: TestApi,
  account: Account,
  submission: GameSubmission,
): Promise<GameRecord> {
  const reply = await call<GameRecord>(api, 'POST', '/games', {
    token: account.token,
    body: submission,
  });
  if (reply.status !== 201)
    throw new Error(`Submitting failed: ${reply.status} ${JSON.stringify(reply.body)}`);
  return reply.body;
}

describe.skipIf(!hasTestDatabase)('games', () => {
  const api = useTestApi();

  describe('POST /games', () => {
    it('plays the game again, saves the count it makes itself and the best', async () => {
      const ann = await register(api(), 'Ann');
      const record = await submit(api(), ann, await survivalRun(api(), ann));
      expect(record).toMatchObject({ mode: 'survival', headStart: 0 });
      expect(record.duration).toBeGreaterThan(0);
      expect(record.duration).toBeLessThan(MAX_SOLO_DURATION_MS);
      expect(record.best).toMatchObject({ result: record.duration, previousBest: null, rank: 1 });
    });

    it('keeps the better run as the best', async () => {
      const ann = await register(api(), 'Ann');
      const first = await submit(api(), ann, await survivalRun(api(), ann, 1));
      const second = await submit(api(), ann, await survivalRun(api(), ann, 2));
      expect(second.best?.previousBest).toBe(first.best?.result);
      expect(second.best?.result).toBe(Math.max(first.duration, second.duration));
    });

    it('puts a new best into the top as news, and counts it in the stats', async () => {
      const ann = await register(api(), 'Ann');
      const record = await submit(api(), ann, await survivalRun(api(), ann));
      const news = await call<NewsItem[]>(api(), 'GET', '/channel/news', { token: ann.token });
      expect(news.body).toEqual([
        expect.objectContaining({
          username: 'Ann',
          mode: 'survival',
          rank: 1,
          result: record.duration,
        }),
      ]);
      const stats = await call<ChannelStats>(api(), 'GET', '/channel/stats', { token: ann.token });
      expect(stats.body).toMatchObject({ gamesPlayed: 1, playtimeMs: record.duration });
    });

    it('makes news only of the run that became the best, saved at the same time', async () => {
      const ann = await register(api(), 'Ann');
      const run = await survivalRun(api(), ann);
      const bests = api().dataSource.getRepository(SoloBestEntity);
      const read = bests.findOneBy.bind(bests);
      const beaten = vi
        .spyOn(bests, 'findOneBy')
        .mockImplementationOnce(async (where: Parameters<typeof read>[0]) => {
          const own = await read(where);
          await submit(api(), ann, run);
          return own;
        });
      onTestFinished(() => beaten.mockRestore());
      const lost = await submit(api(), ann, run);
      const news = await call<NewsItem[]>(api(), 'GET', '/channel/news', { token: ann.token });
      expect(news.body).toEqual([
        expect.objectContaining({
          username: 'Ann',
          mode: 'survival',
          rank: 1,
          result: lost.duration,
        }),
      ]);
    });

    it('saves a game an admin edited, but keeps it off the leaderboard and the news', async () => {
      const ann = await register(api(), 'Ann');
      const run = await survivalRun(api(), ann);
      const edit = { t: 0, type: 'edit', edit: { kind: 'combo', value: 2 } } as const;
      const record = await submit(api(), ann, { ...run, inputs: [edit, ...run.inputs] });
      expect(record.best).toBeNull();
      const news = await call<NewsItem[]>(api(), 'GET', '/channel/news', { token: ann.token });
      expect(news.body).toEqual([]);
      const board = await call<{ entries: unknown[] }>(api(), 'GET', '/solo/survival/leaderboard', {
        token: ann.token,
      });
      expect(board.body.entries).toEqual([]);
    });

    it('saves no game that was not finished', async () => {
      const ann = await register(api(), 'Ann');
      const sprint = await settingsOf(api(), ann.token, 'sprint');
      const reply = await call(api(), 'POST', '/games', {
        token: ann.token,
        body: {
          ...(await survivalRun(api(), ann)),
          mode: 'sprint',
          settingsId: sprint.id,
          duration: 10_000,
        },
      });
      expect(reply.status).toBe(400);
      const mine = await call<SoloLeaderboard>(api(), 'GET', '/solo/sprint/mine', {
        token: ann.token,
      });
      expect(mine.body.entries).toEqual([]);
    });

    it('turns away a game played under other rules: the page needs a reload', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'POST', '/games', {
        token: ann.token,
        body: { ...(await survivalRun(api(), ann)), rulesVersion: GAME_RULES_VERSION - 1 },
      });
      expect(reply.status).toBe(409);
    });

    it.each([
      ['unknown settings', { settingsId: 999_999 }],
      ["another mode's settings", { mode: 'sprint' }],
      ['a head start the mode does not offer', { headStart: 60_000 }],
      ['an unknown mode', { mode: 'versus' }],
      ['a negative seed', { seed: -1 }],
      ['bad handling', { handling: { aimSpeed: 0 } }],
      ['inputs that are no inputs', { inputs: [{ t: 0, type: 'dance' }] }],
      ['an input before the start', { inputs: [{ t: -5, type: 'shoot' }] }],
      ['a game longer than allowed', { duration: MAX_SOLO_DURATION_MS + 1 }],
      ['a negative duration', { duration: -1 }],
      ['an unknown field', { score: 1_000_000 }],
    ])('refuses %s', async (_case, change) => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'POST', '/games', {
        token: ann.token,
        body: { ...(await survivalRun(api(), ann)), ...change },
      });
      expect(reply.status).toBe(400);
    });

    it('refuses a body over 1 MB', async () => {
      const ann = await register(api(), 'Ann');
      const inputs = Array.from({ length: 40_000 }, (_, i) => ({ t: i, type: 'shoot' }));
      const reply = await call(api(), 'POST', '/games', {
        token: ann.token,
        body: { ...(await survivalRun(api(), ann)), inputs },
      });
      expect(reply.status).toBe(413);
    });
  });

  describe('GET /solo/:mode/seasons', () => {
    it("lists the mode's Alpha Stage, which a settings change keeps", async () => {
      const boss = await admin(api());
      const first = await call<Season[]>(api(), 'GET', '/solo/survival/seasons', {
        token: boss.token,
      });
      expect(first.status).toBe(200);
      expect(first.body).toMatchObject([{ name: 'Alpha Stage', until: null }]);

      const current = await settingsOf(api(), boss.token, 'survival');
      await call(api(), 'PUT', '/admin/game-settings/survival', {
        token: boss.token,
        body: {
          settings: { ...current.settings, hold: current.settings.hold === 'off' ? 'once' : 'off' },
          basedOn: [current.id],
        },
      });
      const second = await call<Season[]>(api(), 'GET', '/solo/survival/seasons', {
        token: boss.token,
      });
      expect(second.body).toEqual(first.body);
    });

    it.each([['/solo/versus/seasons'], ['/solo/chess/seasons']])('refuses %s', async (path) => {
      const kim = await guest(api());
      expect((await call(api(), 'GET', path, { token: kim.accessToken })).status).toBe(400);
    });
  });

  describe('GET /solo/:mode/leaderboard', () => {
    it('ranks the best runs, and shows where you are', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const annRun = await submit(api(), ann, await survivalRun(api(), ann, 1));
      const benRun = await submit(api(), ben, await survivalRun(api(), ben, 2));
      const reply = await call<SoloLeaderboard>(api(), 'GET', '/solo/survival/leaderboard', {
        token: ann.token,
      });
      expect(reply.status).toBe(200);
      const longer = annRun.duration >= benRun.duration ? 'Ann' : 'Ben';
      expect(reply.body.entries.map((entry) => entry.username)).toEqual(
        longer === 'Ann' ? ['Ann', 'Ben'] : ['Ben', 'Ann'],
      );
      expect(reply.body.entries.find((entry) => entry.username === 'Ann')).toMatchObject({
        replayGameId: annRun.id,
        maxCombo: annRun.stats.maxCombo,
        bubblesCleared: annRun.stats.cleared + annRun.stats.dropped,
      });
      expect(reply.body.you).toBeNull();
    });

    it("shows the asking player's country only, nationally", async () => {
      const ann = await register(api(), 'Ann');
      await submit(api(), ann, await survivalRun(api(), ann));
      const kim = await guest(api());
      const reply = await call<SoloLeaderboard>(
        api(),
        'GET',
        '/solo/survival/leaderboard?scope=national',
        {
          token: kim.accessToken,
        },
      );
      expect(reply).toMatchObject({ status: 200, body: { entries: [], you: null } });
    });

    it('keeps the bests when the settings change', async () => {
      const boss = await admin(api());
      await submit(api(), boss, await survivalRun(api(), boss));
      const current = await settingsOf(api(), boss.token, 'survival');
      await call(api(), 'PUT', '/admin/game-settings/survival', {
        token: boss.token,
        body: {
          settings: { ...current.settings, hold: current.settings.hold === 'off' ? 'once' : 'off' },
          basedOn: [current.id],
        },
      });
      const now = await call<SoloLeaderboard>(api(), 'GET', '/solo/survival/leaderboard', {
        token: boss.token,
      });
      expect(now.body.entries).toHaveLength(1);
    });

    it.each([['scope=world'], ['season=0'], ['season=x']])('refuses %s', async (query) => {
      const kim = await guest(api());
      const reply = await call(api(), 'GET', `/solo/sprint/leaderboard?${query}`, {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(400);
    });
  });

  describe('GET /solo/:mode/mine', () => {
    it("lists only the player's own runs", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await submit(api(), ben, await survivalRun(api(), ben));
      const none = await call<SoloLeaderboard>(api(), 'GET', '/solo/survival/mine', {
        token: ann.token,
      });
      expect(none).toMatchObject({ status: 200, body: { entries: [] } });
      await submit(api(), ann, await survivalRun(api(), ann));
      const mine = await call<SoloLeaderboard>(api(), 'GET', '/solo/survival/mine', {
        token: ann.token,
      });
      expect(mine.body.entries.map((entry) => entry.username)).toEqual(['Ann']);
    });

    it.each([['/solo/versus/mine'], ['/solo/sprint/mine?season=-3']])(
      'refuses %s',
      async (path) => {
        const ann = await register(api(), 'Ann');
        expect((await call(api(), 'GET', path, { token: ann.token })).status).toBe(400);
      },
    );
  });

  describe('GET /profiles/:username/games', () => {
    it("pages through a player's games, newest first", async () => {
      const ann = await register(api(), 'Ann');
      const first = await submit(api(), ann, await survivalRun(api(), ann, 1));
      const second = await submit(api(), ann, await survivalRun(api(), ann, 2));
      const kim = await guest(api());
      const reply = await call<ProfileGamesPage>(api(), 'GET', '/profiles/ann/games', {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(200);
      expect(reply.body.games.map((game) => game.id)).toEqual([second.id, first.id]);
      expect(reply.body.games[0]).toMatchObject({
        mode: 'survival',
        hasReplay: true,
        opponents: [],
      });
      const older = await call<ProfileGamesPage>(
        api(),
        'GET',
        `/profiles/ann/games?before=${encodeURIComponent(second.playedAt)}`,
        { token: kim.accessToken },
      );
      expect(older.body.games.map((game) => game.id)).toEqual([first.id]);
    });

    it('filters by mode', async () => {
      const ann = await register(api(), 'Ann');
      await submit(api(), ann, await survivalRun(api(), ann));
      const sprints = await call<ProfileGamesPage>(
        api(),
        'GET',
        '/profiles/Ann/games?mode=sprint',
        { token: ann.token },
      );
      expect(sprints.body).toEqual({ games: [], hasMore: false });
    });

    it('says when there is no such player', async () => {
      const kim = await guest(api());
      expect(
        (await call(api(), 'GET', '/profiles/Nobody/games', { token: kim.accessToken })).status,
      ).toBe(404);
    });

    it.each([['mode=chess'], ['before=yesterday'], ['season=x']])('refuses %s', async (query) => {
      await register(api(), 'Ann');
      const kim = await guest(api());
      const reply = await call(api(), 'GET', `/profiles/Ann/games?${query}`, {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(400);
    });
  });

  describe('GET /profiles/:username/records', () => {
    it('adds up the playtime and gives the best run of each mode with its place', async () => {
      const ann = await register(api(), 'Ann');
      const first = await submit(api(), ann, await survivalRun(api(), ann, 1));
      const second = await submit(api(), ann, await survivalRun(api(), ann, 2));
      const kim = await guest(api());
      const reply = await call<ProfileRecords>(api(), 'GET', '/profiles/ann/records', {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(200);
      expect(reply.body).toEqual({
        bests: {
          sprint: null,
          highscore: null,
          survival: {
            result: Math.max(first.duration, second.duration),
            globalPlace: 1,
            nationalPlace: null,
          },
        },
        playtimeMs: first.duration + second.duration,
        country: null,
      });
    });

    it("counts only the country's own runs for the national place", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const cat = await register(api(), 'Cat');
      for (const account of [ann, ben, cat]) {
        await submit(api(), account, await survivalRun(api(), account));
      }
      const { dataSource } = api();
      await dataSource.query(
        `UPDATE "users" SET "country" = CASE "username" WHEN 'Ann' THEN 'DE' ELSE 'CH' END`,
      );
      await dataSource.query(
        `UPDATE "solo_bests" SET "country" = "users"."country" FROM "users" WHERE "users"."id" = "user_id"`,
      );
      const reply = await call<ProfileRecords>(api(), 'GET', '/profiles/cat/records', {
        token: ann.token,
      });
      expect(reply.body).toMatchObject({
        country: 'CH',
        bests: { survival: { globalPlace: 3, nationalPlace: 2 } },
      });
    });

    it('says when there is no such player', async () => {
      const kim = await guest(api());
      expect(
        (await call(api(), 'GET', '/profiles/Nobody/records', { token: kim.accessToken })).status,
      ).toBe(404);
    });
  });

  describe('GET /games/:id/replay', () => {
    it('gives the replay file, to anyone signed in', async () => {
      const ann = await register(api(), 'Ann');
      const record = await submit(api(), ann, await survivalRun(api(), ann));
      const kim = await guest(api());
      const reply = await call<GameReplay>(api(), 'GET', `/games/${record.id}/replay`, {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(200);
      expect(reply.body.seat).toBe(0);
      expect(Buffer.from(reply.body.file, 'base64').length).toBeGreaterThan(0);
    });

    it('says when there is no such game, and refuses an id that is no id', async () => {
      const kim = await guest(api());
      const missing = await call(
        api(),
        'GET',
        '/games/00000000-0000-4000-8000-000000000000/replay',
        {
          token: kim.accessToken,
        },
      );
      expect(missing.status).toBe(404);
      expect(
        (await call(api(), 'GET', '/games/42/replay', { token: kim.accessToken })).status,
      ).toBe(400);
    });
  });
});
