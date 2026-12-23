import {
  type ChannelStats,
  type FriendsOverview,
  type NewsItem,
  type NoticesOverview,
  type PlayerCard,
  unreadNotices,
} from '@blubbio/shared';
import { io } from 'socket.io-client';
import { describe, expect, it } from 'vitest';
import { type Account, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

async function ban(api: TestApi, account: Account): Promise<void> {
  await api.dataSource.query(`UPDATE "users" SET "banned_at" = NOW() WHERE "id" = $1`, [
    account.user.id,
  ]);
}

function names(players: PlayerCard[]): string[] {
  return players.map((player) => player.username);
}

async function overview(api: TestApi, account: Account): Promise<FriendsOverview> {
  return (await call<FriendsOverview>(api, 'GET', '/friends', { token: account.token })).body;
}

async function befriend(api: TestApi, { token }: Account, username: string): Promise<void> {
  await call(api, 'POST', '/friends', { token, body: { username } });
}

async function heard(
  api: TestApi,
  { token }: Account,
): Promise<{ list: string[]; unread: number }> {
  const { body } = await call<NoticesOverview>(api, 'GET', '/notifications', { token });
  const list = body.notices.map((notice) =>
    notice.kind === 'message' ? notice.text : `${notice.player.username} ${notice.kind}`,
  );
  return { list, unread: unreadNotices(body) };
}

describe.skipIf(!hasTestDatabase)('channel', () => {
  const api = useTestApi();

  describe('GET /channel/stats', () => {
    it('counts nothing on an empty site', async () => {
      const kim = await guest(api());
      const reply = await call<ChannelStats>(api(), 'GET', '/channel/stats', {
        token: kim.accessToken,
      });
      expect(reply).toMatchObject({
        status: 200,
        body: { online: 0, playing: 0, registeredPlayers: 0, gamesPlayed: 0, playtimeMs: 0 },
      });
    });

    it('counts registered players but not banned ones, and who has the site open', async () => {
      const ann = await register(api(), 'Ann');
      await ban(api(), await register(api(), 'Ben'));
      const socket = io(api().url, { auth: { token: ann.token }, transports: ['websocket'] });
      try {
        await new Promise<void>((resolve) => socket.once('connect', resolve));
        await expect
          .poll(
            async () =>
              (await call<ChannelStats>(api(), 'GET', '/channel/stats', { token: ann.token })).body,
          )
          .toMatchObject({ online: 1, playing: 0, registeredPlayers: 1 });
      } finally {
        socket.disconnect();
      }
    });
  });

  describe('GET /channel/news', () => {
    it('is empty until a best makes the top', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call<NewsItem[]>(api(), 'GET', '/channel/news', { token: ann.token });
      expect(reply).toMatchObject({ status: 200, body: [] });
    });
  });

  describe('GET /players/search', () => {
    it('puts names that start with the query first, and leaves out banned players', async () => {
      const ann = await register(api(), 'Ann');
      for (const name of ['Joanna', 'Annika', 'Bob']) await register(api(), name);
      await ban(api(), await register(api(), 'Annabel'));
      const reply = await call<PlayerCard[]>(api(), 'GET', '/players/search?query=ann', {
        token: ann.token,
      });
      expect(reply.status).toBe(200);
      expect(names(reply.body)).toEqual(['Ann', 'Annika', 'Joanna']);
      expect(JSON.stringify(reply.body)).not.toMatch(/email/i);
    });

    it('takes % and _ as letters, not as patterns', async () => {
      const ann = await register(api(), 'Ann');
      await register(api(), 'Under_Score');
      for (const query of ['%25', '_']) {
        const reply = await call<PlayerCard[]>(api(), 'GET', `/players/search?query=${query}`, {
          token: ann.token,
        });
        expect(names(reply.body), query).toEqual(query === '_' ? ['Under_Score'] : []);
      }
    });

    it('shows at most ten', async () => {
      const ann = await register(api(), 'Ann');
      for (let i = 0; i < 12; i += 1) await register(api(), `Player${i}`);
      const reply = await call<PlayerCard[]>(api(), 'GET', '/players/search?query=player', {
        token: ann.token,
      });
      expect(reply.body).toHaveLength(10);
    });

    it.each([[''], ['%20%20%20'], ['A'.repeat(16)]])('refuses the query "%s"', async (query) => {
      const ann = await register(api(), 'Ann');
      await register(api(), 'Ben');
      const reply = await call(api(), 'GET', `/players/search?query=${query}`, {
        token: ann.token,
      });
      expect(reply.status).toBe(400);
    });

    it('refuses a request without a query', async () => {
      const kim = await guest(api());
      const reply = await call(api(), 'GET', '/players/search', { token: kim.accessToken });
      expect(reply.status).toBe(400);
    });
  });

  describe('GET /friends', () => {
    it('starts empty', async () => {
      const ann = await register(api(), 'Ann');
      expect(await overview(api(), ann)).toEqual({ friends: [], incoming: [], outgoing: [] });
    });

    it('shows what friends do', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      await call(api(), 'POST', '/friends', { token: ben.token, body: { username: 'Ann' } });
      const { friends } = await overview(api(), ann);
      expect(friends).toEqual([
        expect.objectContaining({
          username: 'Ben',
          activity: { kind: 'offline', lastOnline: null },
        }),
      ]);
    });

    it('shows when an offline friend was last online', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      await call(api(), 'POST', '/friends', { token: ben.token, body: { username: 'Ann' } });
      const before = Date.now();
      const socket = io(api().url, { auth: { token: ben.token }, transports: ['websocket'] });
      await new Promise<void>((resolve) => socket.once('connect', resolve));
      await expect
        .poll(async () => (await overview(api(), ann)).friends[0]?.activity.kind)
        .toBe('menus');
      socket.disconnect();
      await expect
        .poll(async () => (await overview(api(), ann)).friends[0]?.activity)
        .toEqual({ kind: 'offline', lastOnline: expect.any(String) });
      const { activity } = (await overview(api(), ann)).friends[0] ?? {};
      const lastOnline = activity?.kind === 'offline' ? activity.lastOnline : null;
      expect(Date.parse(lastOnline ?? '')).toBeGreaterThanOrEqual(before - 1000);
    });
  });

  describe('POST /friends', () => {
    it('asks, and the other side sees the request', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const reply = await call<FriendsOverview>(api(), 'POST', '/friends', {
        token: ann.token,
        body: { username: 'bEN' },
      });
      expect(reply.status).toBe(201);
      expect(names(reply.body.outgoing)).toEqual(['Ben']);
      expect(names((await overview(api(), ben)).incoming)).toEqual(['Ann']);
    });

    it('asking twice changes nothing', async () => {
      const ann = await register(api(), 'Ann');
      await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      const again = await call<FriendsOverview>(api(), 'POST', '/friends', {
        token: ann.token,
        body: { username: 'Ben' },
      });
      expect(again.status).toBe(201);
      expect(names(again.body.outgoing)).toEqual(['Ben']);
    });

    it('accepts when they asked first, and then it is taken', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      const accepted = await call<FriendsOverview>(api(), 'POST', '/friends', {
        token: ben.token,
        body: { username: 'Ann' },
      });
      expect(names(accepted.body.friends)).toEqual(['Ann']);
      expect(accepted.body.incoming).toEqual([]);
      expect(names((await overview(api(), ann)).friends)).toEqual(['Ben']);
      for (const [from, to] of [
        [ann, 'Ben'],
        [ben, 'Ann'],
      ] as const) {
        const reply = await call(api(), 'POST', '/friends', {
          token: from.token,
          body: { username: to },
        });
        expect(reply.status).toBe(409);
      }
    });

    it('makes friends when both ask at the same moment', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await Promise.all([
        call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } }),
        call(api(), 'POST', '/friends', { token: ben.token, body: { username: 'Ann' } }),
      ]);
      for (const [player, friend] of [
        [ann, 'Ben'],
        [ben, 'Ann'],
      ] as const) {
        const { friends, incoming, outgoing } = await overview(api(), player);
        expect(names(friends)).toEqual([friend]);
        expect([...incoming, ...outgoing]).toEqual([]);
      }
    });

    it('refuses yourself, unknown and banned players', async () => {
      const ann = await register(api(), 'Ann');
      await ban(api(), await register(api(), 'Ben'));
      const own = await call(api(), 'POST', '/friends', {
        token: ann.token,
        body: { username: 'ANN' },
      });
      expect(own.status).toBe(400);
      for (const username of ['Nobody', 'Ben', 'Guest-Kim']) {
        const reply = await call(api(), 'POST', '/friends', {
          token: ann.token,
          body: { username },
        });
        expect(reply.status, username).toBe(404);
      }
    });

    it.each([[{}], [{ username: '' }], [{ username: 'A'.repeat(16) }], [{ username: 7 }]])(
      'refuses %j',
      async (body) => {
        const ann = await register(api(), 'Ann');
        expect((await call(api(), 'POST', '/friends', { token: ann.token, body })).status).toBe(
          400,
        );
      },
    );
  });

  describe('DELETE /friends/:username', () => {
    it('ends a friendship for both', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      await call(api(), 'POST', '/friends', { token: ben.token, body: { username: 'Ann' } });
      const reply = await call<FriendsOverview>(api(), 'DELETE', '/friends/ben', {
        token: ann.token,
      });
      expect(reply).toMatchObject({ status: 200, body: { friends: [] } });
      expect((await overview(api(), ben)).friends).toEqual([]);
    });

    it('takes back a request, or turns one down', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      await call(api(), 'DELETE', '/friends/Ben', { token: ann.token });
      expect((await overview(api(), ben)).incoming).toEqual([]);

      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      await call(api(), 'DELETE', '/friends/Ann', { token: ben.token });
      expect((await overview(api(), ann)).outgoing).toEqual([]);
    });

    it('says when there was nothing to end, or no such player', async () => {
      const ann = await register(api(), 'Ann');
      await register(api(), 'Ben');
      for (const username of ['Ben', 'Nobody']) {
        const reply = await call(api(), 'DELETE', `/friends/${username}`, { token: ann.token });
        expect(reply.status, username).toBe(404);
      }
    });
  });

  describe('GET /notifications', () => {
    it('keeps who asked and who accepted, newest first', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const cat = await register(api(), 'Cat');
      await befriend(api(), ann, 'Ben');
      expect(await heard(api(), ann)).toEqual({ list: [], unread: 0 });
      expect(await heard(api(), ben)).toEqual({ list: ['Ann friend:requested'], unread: 1 });
      await befriend(api(), ben, 'Ann');
      await befriend(api(), cat, 'Ann');
      const list = ['Cat friend:requested', 'Ben friend:accepted'];
      expect(await heard(api(), ann)).toEqual({ list, unread: 2 });
    });

    it('is for accounts only', async () => {
      const { accessToken: token } = await guest(api());
      expect((await call(api(), 'GET', '/notifications', { token })).status).toBe(403);
    });
  });

  describe('POST /notifications/read', () => {
    it('leaves nothing unread, but for this player only and until the next one', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await befriend(api(), ann, 'Ben');
      await befriend(api(), ben, 'Ann');
      const read = await call(api(), 'POST', '/notifications/read', { token: ann.token });
      expect(read.status).toBe(204);
      expect(await heard(api(), ann)).toEqual({ list: ['Ben friend:accepted'], unread: 0 });
      expect((await heard(api(), ben)).unread).toBe(1);
      await befriend(api(), await register(api(), 'Cat'), 'Ann');
      expect((await heard(api(), ann)).unread).toBe(1);
    });
  });
});
