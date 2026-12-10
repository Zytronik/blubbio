import { APP_VERSION, type FeatureRequest } from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { type Account, admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

async function post(api: TestApi, account: Account, title: string): Promise<FeatureRequest> {
  const reply = await call<FeatureRequest>(api, 'POST', '/roadmap', {
    token: account.token,
    body: { title, description: '' },
  });
  expect(reply.status).toBe(201);
  return reply.body;
}

async function list(api: TestApi, token: string): Promise<FeatureRequest[]> {
  return (await call<FeatureRequest[]>(api, 'GET', '/roadmap', { token })).body;
}

describe.skipIf(!hasTestDatabase)('roadmap', () => {
  const api = useTestApi();

  async function setStatus(
    token: string,
    id: number,
    status: string,
  ): Promise<{ status: number; body: FeatureRequest }> {
    return call<FeatureRequest>(api(), 'PUT', `/admin/roadmap/${id}/status`, {
      token,
      body: { status },
    });
  }

  describe('GET /roadmap', () => {
    it('lists every request for guests too, the most voted first', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const chat = await post(api(), ann, 'Spectator chat');
      const skins = await post(api(), ben, 'Bubble skins');
      await call(api(), 'PUT', `/roadmap/${skins.id}/vote`, { token: ann.token });
      const kim = await guest(api());
      expect(await list(api(), kim.accessToken)).toEqual([
        { ...skins, votes: 2, voted: false },
        { ...chat, voted: false },
      ]);
    });
  });

  describe('GET /roadmap (banned players)', () => {
    it("hides a banned player's open requests and votes, but keeps the roadmap and the admin's list", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const cid = await register(api(), 'Cid');
      const boss = await admin(api());
      const idea = await post(api(), ann, 'Bubble skins');
      const planned = await post(api(), ann, 'Spectator chat');
      await setStatus(boss.token, planned.id, 'planned');
      await call(api(), 'PUT', `/roadmap/${planned.id}/vote`, { token: ben.token });
      await call(api(), 'PUT', `/roadmap/${planned.id}/vote`, { token: cid.token });
      await call(api(), 'PUT', `/admin/users/${ben.user.id}/ban`, { token: boss.token });
      await call(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, { token: boss.token });
      const kim = await guest(api());
      const seen = await list(api(), kim.accessToken);
      expect(seen.map(({ title, votes }) => [title, votes])).toEqual([['Spectator chat', 1]]);
      const managed = await list(api(), boss.token);
      expect(managed.map(({ id }) => id).toSorted()).toEqual([idea.id, planned.id].toSorted());
    });
  });

  describe('POST /roadmap', () => {
    it("posts a request with its author's vote", async () => {
      const ann = await register(api(), 'Ann');
      expect(await post(api(), ann, '  Spectator chat  ')).toMatchObject({
        title: 'Spectator chat',
        author: 'Ann',
        status: 'open',
        shippedIn: null,
        votes: 1,
        voted: true,
      });
    });

    it('is for registered players only', async () => {
      const kim = await guest(api());
      const body = { title: 'Guest idea', description: '' };
      const reply = await call(api(), 'POST', '/roadmap', { token: kim.accessToken, body });
      expect(reply.status).toBe(403);
    });

    it.each([
      ['a title too short', { title: 'ab', description: '' }],
      ['a title too long', { title: 'x'.repeat(81), description: '' }],
      ['a description too long', { title: 'Chat', description: 'x'.repeat(501) }],
      ['no description', { title: 'Chat' }],
    ])('refuses %s', async (_case, body) => {
      const ann = await register(api(), 'Ann');
      expect((await call(api(), 'POST', '/roadmap', { token: ann.token, body })).status).toBe(400);
    });
  });

  describe('PUT /roadmap/:id/vote', () => {
    it('counts one vote per player however often they vote', async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const chat = await post(api(), ann, 'Spectator chat');
      for (let i = 0; i < 2; i++) {
        await call(api(), 'PUT', `/roadmap/${chat.id}/vote`, { token: ben.token });
      }
      expect(await list(api(), ben.token)).toEqual([{ ...chat, votes: 2, voted: true }]);
    });

    it('says when there is no such request, and refuses guests', async () => {
      const ann = await register(api(), 'Ann');
      const chat = await post(api(), ann, 'Spectator chat');
      const kim = await guest(api());
      const vote = (id: number | string, token: string): Promise<{ status: number }> =>
        call(api(), 'PUT', `/roadmap/${id}/vote`, { token });
      expect((await vote(chat.id + 100, ann.token)).status).toBe(404);
      expect((await vote('chat', ann.token)).status).toBe(400);
      expect((await vote(chat.id, kim.accessToken)).status).toBe(403);
    });
  });

  describe('DELETE /roadmap/:id/vote', () => {
    it('takes a vote back', async () => {
      const ann = await register(api(), 'Ann');
      const chat = await post(api(), ann, 'Spectator chat');
      const back = await call<FeatureRequest>(api(), 'DELETE', `/roadmap/${chat.id}/vote`, {
        token: ann.token,
      });
      expect(back).toMatchObject({ status: 200, body: { votes: 0, voted: false } });
    });
  });

  describe('PUT /admin/roadmap/:id/status', () => {
    it('moves a request onto the roadmap and ships it in this version', async () => {
      const ann = await register(api(), 'Ann');
      const boss = await admin(api());
      const chat = await post(api(), ann, 'Spectator chat');
      expect((await setStatus(boss.token, chat.id, 'now')).body).toMatchObject({
        status: 'now',
        shippedIn: null,
      });
      expect((await setStatus(boss.token, chat.id, 'shipped')).body).toMatchObject({
        status: 'shipped',
        shippedIn: APP_VERSION,
      });
      expect((await setStatus(boss.token, chat.id, 'open')).body.shippedIn).toBeNull();
    });

    it('refuses what is no status, and players who are no admins', async () => {
      const ann = await register(api(), 'Ann');
      const boss = await admin(api());
      const chat = await post(api(), ann, 'Spectator chat');
      expect((await setStatus(boss.token, chat.id, 'soon')).status).toBe(400);
      expect((await setStatus(boss.token, chat.id + 100, 'now')).status).toBe(404);
      expect((await setStatus(ann.token, chat.id, 'now')).status).toBe(403);
    });
  });

  describe('DELETE /admin/roadmap/:id', () => {
    it('deletes a request with its votes', async () => {
      const ann = await register(api(), 'Ann');
      const boss = await admin(api());
      const chat = await post(api(), ann, 'Spectator chat');
      const remove = (): Promise<{ status: number }> =>
        call(api(), 'DELETE', `/admin/roadmap/${chat.id}`, { token: boss.token });
      expect((await remove()).status).toBe(204);
      expect(await list(api(), ann.token)).toEqual([]);
      expect((await remove()).status).toBe(404);
    });
  });
});
