import type { RankedGame, RankedLeaderboardEntry, RankedStanding } from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { type Account, guest, login, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

interface Rating {
  rating: number;
  deviation: number;
  daysAway?: number;
  everRanked?: boolean;
}

async function rate(
  api: TestApi,
  account: Account,
  { rating, deviation, daysAway = 0, everRanked = deviation < 200 }: Rating,
): Promise<void> {
  await api.dataSource.query(
    `INSERT INTO "ranked_ratings"
       ("user_id", "rating", "deviation", "volatility", "played", "won", "last_played_at", "first_ranked_at")
     VALUES ($1, $2, $3, 0.06, 10, 6, NOW() - make_interval(days => $4),
       CASE WHEN $5 THEN NOW() - make_interval(days => $4) END)`,
    [account.user.id, rating, deviation, daysAway, everRanked],
  );
}

async function fromCountry(api: TestApi, account: Account, country: string): Promise<Account> {
  await api.dataSource.query('UPDATE "users" SET "country" = $1 WHERE "id" = $2', [
    country,
    account.user.id,
  ]);
  return login(api, account.user.username);
}

async function rankedGame(
  api: TestApi,
  account: Account,
  change: number,
  minutesAgo: number,
  stats: object = {},
): Promise<void> {
  await api.dataSource.query(
    `INSERT INTO "games" ("id", "user_id", "mode", "status", "duration_ms", "stats", "rating_change", "played_at")
     VALUES (gen_random_uuid(), $1, 'versus', $2, 60000, $5, $3, NOW() - make_interval(mins => $4))`,
    [account.user.id, change > 0 ? 'won' : 'lost', change, minutesAgo, stats],
  );
}

describe.skipIf(!hasTestDatabase)('ranked', () => {
  const api = useTestApi();

  describe('GET /ranked/me', () => {
    it('shows a new player as unranked, never ranked, with no places', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call<RankedStanding>(api(), 'GET', '/ranked/me', { token: ann.token });
      expect(reply.status).toBe(200);
      expect(reply.body).toMatchObject({
        rating: 1500,
        deviation: 350,
        unranked: true,
        wasRanked: false,
        globalPlace: null,
        nationalPlace: null,
        played: 0,
        won: 0,
      });
    });

    it('places a ranked player globally and in their country', async () => {
      const ann = await fromCountry(api(), await register(api(), 'Ann'), 'CH');
      const ben = await fromCountry(api(), await register(api(), 'Ben'), 'DE');
      await rate(api(), ann, { rating: 1600, deviation: 60 });
      await rate(api(), ben, { rating: 1700, deviation: 60 });
      const reply = await call<RankedStanding>(api(), 'GET', '/ranked/me', { token: ann.token });
      expect(reply.body).toMatchObject({
        unranked: false,
        wasRanked: true,
        globalPlace: 2,
        nationalPlace: 1,
        played: 10,
        won: 6,
      });
    });

    it('averages the bubbles per second and attack per minute of the ranked games', async () => {
      const ann = await register(api(), 'Ann');
      const pace = async (): Promise<unknown> =>
        (await call(api(), 'GET', '/ranked/me', { token: ann.token })).body;
      await expect(pace()).resolves.toMatchObject({
        bubblesPerSecond: null,
        attackPerMinute: null,
      });
      await rankedGame(api(), ann, 10, 1, { shots: 60, attack: 20 });
      await rankedGame(api(), ann, -10, 2, { shots: 120, attack: 31 });
      await expect(pace()).resolves.toMatchObject({
        bubblesPerSecond: 1.5,
        attackPerMinute: 25.5,
      });
    });

    it('has no national place without a country', async () => {
      const ann = await register(api(), 'Ann');
      await rate(api(), ann, { rating: 1600, deviation: 60 });
      const reply = await call<RankedStanding>(api(), 'GET', '/ranked/me', { token: ann.token });
      expect(reply.body).toMatchObject({ globalPlace: 1, nationalPlace: null });
    });

    it('makes a player unranked again after long enough away', async () => {
      const ann = await register(api(), 'Ann');
      await rate(api(), ann, { rating: 1600, deviation: 60, daysAway: 400, everRanked: true });
      const reply = await call<RankedStanding>(api(), 'GET', '/ranked/me', { token: ann.token });
      expect(reply.body).toMatchObject({ unranked: true, wasRanked: true, globalPlace: null });
      expect(reply.body.deviation).toBeGreaterThan(60);
    });
  });

  describe('GET /ranked/games', () => {
    it('is empty before the first ranked match', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'GET', '/ranked/games', { token: ann.token });
      expect(reply).toMatchObject({ status: 200, body: [] });
    });

    it('lists the latest ten ranked games, newest first, without other games', async () => {
      const ann = await register(api(), 'Ann');
      for (let i = 1; i <= 12; i += 1) await rankedGame(api(), ann, i % 2 === 0 ? 10 : -10, i);
      await api().dataSource.query(
        `INSERT INTO "games" ("id", "user_id", "mode", "status", "duration_ms", "stats")
         VALUES (gen_random_uuid(), $1, 'versus', 'won', 1000, '{}')`,
        [ann.user.id],
      );
      const reply = await call<RankedGame[]>(api(), 'GET', '/ranked/games', { token: ann.token });
      expect(reply.body).toHaveLength(10);
      expect(reply.body.map((game) => game.change)).toEqual([
        -10, 10, -10, 10, -10, 10, -10, 10, -10, 10,
      ]);
      expect(reply.body[0]).toMatchObject({ won: false, opponent: null });
    });

    it('keeps both scores of a match whose opponent is gone', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const [{ id: replayId }] = (await api().dataSource.query(
        `INSERT INTO "replays" ("id", "mode", "rules_version", "settings", "duration_ms", "players", "wins", "rounds")
         VALUES (gen_random_uuid(), 'versus', 1, '{}', 60000, '[]', '[3, 2]', '[]') RETURNING "id"`,
      )) as { id: string }[];
      for (const [account, seat, status, change] of [
        [ann, 0, 'won', 12],
        [ben, 1, 'lost', -12],
      ] as const) {
        await api().dataSource.query(
          `INSERT INTO "games" ("id", "user_id", "mode", "status", "duration_ms", "stats", "rating_change", "replay_id", "seat")
           VALUES (gen_random_uuid(), $1, 'versus', $2, 60000, '{}', $3, $4, $5)`,
          [account.user.id, status, change, replayId, seat],
        );
      }
      const before = await call<RankedGame[]>(api(), 'GET', '/ranked/games', { token: ann.token });
      expect(before.body).toMatchObject([{ score: [3, 2], opponent: { username: 'Ben' } }]);
      await api().dataSource.query(`DELETE FROM "games" WHERE "user_id" = $1`, [ben.user.id]);
      const after = await call<RankedGame[]>(api(), 'GET', '/ranked/games', { token: ann.token });
      expect(after.body).toMatchObject([{ score: [3, 2], opponent: null, won: true }]);
    });

    it("shows nobody else's games", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await rankedGame(api(), ben, 12, 1);
      const reply = await call(api(), 'GET', '/ranked/games', { token: ann.token });
      expect(reply.body).toEqual([]);
    });
  });

  describe('GET /ranked/leaderboard', () => {
    it('ranks by rating, leaving out unranked, decayed and banned players', async () => {
      const players: Account[] = [];
      for (const name of ['Ann', 'Ben', 'Cid', 'Dee', 'Eve'])
        players.push(await register(api(), name));
      const [ann, ben, cid, dee, eve] = players;
      if (!ann || !ben || !cid || !dee || !eve) throw new Error('Five players');
      await rate(api(), ann, { rating: 1550, deviation: 60 });
      await rankedGame(api(), ann, 10, 1, { shots: 90, attack: 40 });
      await rate(api(), ben, { rating: 1800, deviation: 60 });
      await rate(api(), cid, { rating: 1900, deviation: 300 });
      await rate(api(), dee, { rating: 2000, deviation: 60, daysAway: 400 });
      await rate(api(), eve, { rating: 2100, deviation: 60 });
      await api().dataSource.query(`UPDATE "users" SET "banned_at" = NOW() WHERE "id" = $1`, [
        eve.user.id,
      ]);
      const kim = await guest(api());
      const reply = await call<RankedLeaderboardEntry[]>(api(), 'GET', '/ranked/leaderboard', {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(200);
      expect(reply.body.map((entry) => [entry.place, entry.player.username, entry.rating])).toEqual(
        [
          [1, 'Ben', 1800],
          [2, 'Ann', 1550],
        ],
      );
      expect(
        reply.body.map(({ bubblesPerSecond, attackPerMinute }) => [
          bubblesPerSecond,
          attackPerMinute,
        ]),
      ).toEqual([
        [null, null],
        [1.5, 40],
      ]);
      const global = await call(api(), 'GET', '/ranked/leaderboard?scope=global', {
        token: kim.accessToken,
      });
      expect(global.body).toEqual(reply.body);
    });

    it("shows the asking player's country, and nothing without one", async () => {
      const ann = await fromCountry(api(), await register(api(), 'Ann'), 'CH');
      const ben = await fromCountry(api(), await register(api(), 'Ben'), 'DE');
      await rate(api(), ann, { rating: 1600, deviation: 60 });
      await rate(api(), ben, { rating: 1700, deviation: 60 });
      const swiss = await call<RankedLeaderboardEntry[]>(
        api(),
        'GET',
        '/ranked/leaderboard?scope=national',
        { token: ann.token },
      );
      expect(swiss.body.map((entry) => entry.player.username)).toEqual(['Ann']);
      const kim = await guest(api());
      const nowhere = await call(api(), 'GET', '/ranked/leaderboard?scope=national', {
        token: kim.accessToken,
      });
      expect(nowhere).toMatchObject({ status: 200, body: [] });
    });

    it('refuses an unknown scope', async () => {
      const kim = await guest(api());
      const reply = await call(api(), 'GET', '/ranked/leaderboard?scope=world', {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(400);
    });
  });
});
