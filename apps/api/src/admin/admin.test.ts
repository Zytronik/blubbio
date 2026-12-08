import {
  type AdminRoom,
  type AdminUser,
  type AdminUserPage,
  ADMIN_USERS_PAGE_SIZE,
  DEFAULT_SETTINGS,
  type ModeSettings,
  type PasswordResetLink,
  type RunningGame,
} from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { PASSWORD, admin, login, register } from '../testing/accounts';
import { call } from '../testing/http';
import { useSockets } from '../testing/sockets';
import { useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

const NO_ONE = '00000000-0000-4000-8000-000000000000';

describe.skipIf(!hasTestDatabase)('admin', () => {
  const api = useTestApi();
  const connect = useSockets(() => api().url);

  describe('GET /admin/rooms', () => {
    it('lists every room, private ones too, with what only admins see', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const socket = await connect(ann.token);
      await socket.emitWithAck('room:create', {
        settings: { name: 'Secret', maxPlayers: 2, isPrivate: true, firstTo: 1 },
        handling: DEFAULT_SETTINGS.handling,
      });
      const reply = await call<AdminRoom[]>(api(), 'GET', '/admin/rooms', { token: boss.token });
      expect(reply.status).toBe(200);
      expect(reply.body).toEqual([
        expect.objectContaining({
          settings: expect.objectContaining({ name: 'Secret', isPrivate: true }),
          createdAt: expect.any(String),
          gameStartedAt: null,
          kicked: 0,
        }),
      ]);
    });

    it('is empty without rooms', async () => {
      const boss = await admin(api());
      expect((await call(api(), 'GET', '/admin/rooms', { token: boss.token })).body).toEqual([]);
    });
  });

  describe('GET /admin/games', () => {
    it('lists the solo games being played', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const sprint = await call<ModeSettings>(api(), 'GET', '/game-settings/sprint', {
        token: ann.token,
      });
      const socket = await connect(ann.token);
      socket.emit('solo:start', {
        mode: 'sprint',
        settingsId: sprint.body.id,
        seed: 1,
        handling: DEFAULT_SETTINGS.handling,
        headStart: 0,
      });
      await expect
        .poll(
          async () =>
            (await call<RunningGame[]>(api(), 'GET', '/admin/games', { token: boss.token })).body,
        )
        .toEqual([
          expect.objectContaining({
            mode: 'sprint',
            player: expect.objectContaining({ username: 'Ann' }),
          }),
        ]);
      socket.emit('solo:end');
      await expect
        .poll(async () => (await call(api(), 'GET', '/admin/games', { token: boss.token })).body)
        .toEqual([]);
    });
  });

  describe('GET /admin/users', () => {
    it('lists the newest first, with emails, roles and bans', async () => {
      const boss = await admin(api());
      await register(api(), 'Ann', 'ann@example.com');
      const reply = await call<AdminUserPage>(api(), 'GET', '/admin/users', { token: boss.token });
      expect(reply.status).toBe(200);
      expect(reply.body.total).toBe(2);
      expect(reply.body.users.map((user) => user.username)).toEqual(['Ann', 'Boss']);
      expect(reply.body.users[0]).toMatchObject({
        email: 'ann@example.com',
        role: 'user',
        bannedAt: null,
      });
    });

    it('searches names and emails, in any case, with % and _ as letters', async () => {
      const boss = await admin(api());
      await register(api(), 'Ann', 'ann@example.com');
      await register(api(), 'Ben', 'ben@corp.example');
      await register(api(), 'Under_Score');
      for (const [search, found] of [
        ['ANN', ['Ann']],
        ['corp', ['Ben']],
        ['_', ['Under_Score']],
        ['%25', []],
        ['nobody', []],
      ] as const) {
        const reply = await call<AdminUserPage>(api(), 'GET', `/admin/users?search=${search}`, {
          token: boss.token,
        });
        expect(
          reply.body.users.map((user) => user.username),
          search,
        ).toEqual(found);
      }
    });

    it('pages through many', async () => {
      const boss = await admin(api());
      await api().dataSource.query(
        `INSERT INTO "users" ("id", "username", "username_key", "password_hash")
         SELECT gen_random_uuid(), 'P' || n, 'p' || n, 'x' FROM generate_series(1, $1) AS n`,
        [ADMIN_USERS_PAGE_SIZE],
      );
      const first = await call<AdminUserPage>(api(), 'GET', '/admin/users?page=1', {
        token: boss.token,
      });
      const second = await call<AdminUserPage>(api(), 'GET', '/admin/users?page=2', {
        token: boss.token,
      });
      const beyond = await call<AdminUserPage>(api(), 'GET', '/admin/users?page=3', {
        token: boss.token,
      });
      expect(first.body.users).toHaveLength(ADMIN_USERS_PAGE_SIZE);
      expect(second.body.users).toHaveLength(1);
      expect(beyond.body).toEqual({ users: [], total: ADMIN_USERS_PAGE_SIZE + 1 });
    });

    it.each([['page=0'], ['page=-1'], ['page=1.5'], ['page=two'], [`search=${'x'.repeat(255)}`]])(
      'refuses %s',
      async (query) => {
        const boss = await admin(api());
        expect(
          (await call(api(), 'GET', `/admin/users?${query}`, { token: boss.token })).status,
        ).toBe(400);
      },
    );
  });

  describe('PUT /admin/users/:id/role', () => {
    it('makes a player an admin, which their next session carries', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const reply = await call<AdminUser>(api(), 'PUT', `/admin/users/${ann.user.id}/role`, {
        token: boss.token,
        body: { role: 'admin' },
      });
      expect(reply).toMatchObject({ status: 200, body: { username: 'Ann', role: 'admin' } });
      const refreshed = await call<{ user: { role: string } }>(api(), 'POST', '/auth/refresh', {
        cookie: ann.cookie,
      });
      expect(refreshed.body.user.role).toBe('admin');
    });

    it('takes an admin role back, but never your own', async () => {
      const boss = await admin(api());
      const other = await admin(api(), 'Chief');
      const demoted = await call<AdminUser>(api(), 'PUT', `/admin/users/${other.user.id}/role`, {
        token: boss.token,
        body: { role: 'user' },
      });
      expect(demoted.body.role).toBe('user');
      const own = await call(api(), 'PUT', `/admin/users/${boss.user.id}/role`, {
        token: boss.token,
        body: { role: 'user' },
      });
      expect(own.status).toBe(400);
      const keep = await call(api(), 'PUT', `/admin/users/${boss.user.id}/role`, {
        token: boss.token,
        body: { role: 'admin' },
      });
      expect(keep.status).toBe(200);
    });

    it.each([[{ role: 'guest' }], [{ role: 'god' }], [{}]])('refuses %j', async (body) => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'PUT', `/admin/users/${ann.user.id}/role`, {
        token: boss.token,
        body,
      });
      expect(reply.status).toBe(400);
    });

    it('says when there is no such player, and refuses an id that is no id', async () => {
      const boss = await admin(api());
      const missing = await call(api(), 'PUT', `/admin/users/${NO_ONE}/role`, {
        token: boss.token,
        body: { role: 'user' },
      });
      expect(missing.status).toBe(404);
      const malformed = await call(api(), 'PUT', '/admin/users/42/role', {
        token: boss.token,
        body: { role: 'user' },
      });
      expect(malformed.status).toBe(400);
    });
  });

  describe('PUT /admin/users/:id/ban', () => {
    it('bans: no login, and every session ends', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const reply = await call<AdminUser>(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, {
        token: boss.token,
      });
      expect(reply.status).toBe(200);
      expect(reply.body.bannedAt).toEqual(expect.any(String));
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
      const loginAgain = await call(api(), 'POST', '/auth/login', {
        body: { username: 'Ann', password: PASSWORD },
      });
      expect(loginAgain.status).toBe(403);
    });

    it("hides a banned player's profile and games", async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      await call(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, { token: boss.token });
      for (const path of ['/profiles/Ann', '/profiles/Ann/games']) {
        expect((await call(api(), 'GET', path, { token: boss.token })).status).toBe(404);
      }
    });

    it('never bans yourself, and says when there is no such player', async () => {
      const boss = await admin(api());
      expect(
        (await call(api(), 'PUT', `/admin/users/${boss.user.id}/ban`, { token: boss.token }))
          .status,
      ).toBe(400);
      expect(
        (await call(api(), 'PUT', `/admin/users/${NO_ONE}/ban`, { token: boss.token })).status,
      ).toBe(404);
    });
  });

  describe('DELETE /admin/users/:id/ban', () => {
    it('lifts a ban, and the player can log in again', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      await call(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, { token: boss.token });
      const reply = await call<AdminUser>(api(), 'DELETE', `/admin/users/${ann.user.id}/ban`, {
        token: boss.token,
      });
      expect(reply).toMatchObject({ status: 200, body: { bannedAt: null } });
      await expect(login(api(), 'Ann')).resolves.toBeDefined();
    });

    it('is fine for a player who was not banned, and says when there is no such player', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      expect(
        (await call(api(), 'DELETE', `/admin/users/${ann.user.id}/ban`, { token: boss.token }))
          .status,
      ).toBe(200);
      expect(
        (await call(api(), 'DELETE', `/admin/users/${NO_ONE}/ban`, { token: boss.token })).status,
      ).toBe(404);
    });
  });

  describe('DELETE /admin/users/:id', () => {
    it('deletes the account, its sessions, friendships and pictures', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await call(api(), 'POST', '/friends', { token: ann.token, body: { username: 'Ben' } });
      const png = new FormData();
      png.append(
        'file',
        new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])]),
        'a.png',
      );
      const avatar = await call<{ avatarUrl: string }>(api(), 'PUT', '/users/me/avatar', {
        token: ann.token,
        form: png,
      });

      const reply = await call(api(), 'DELETE', `/admin/users/${ann.user.id}`, {
        token: boss.token,
      });
      expect(reply.status).toBe(204);
      expect(api().uploads.removed).toEqual([avatar.body.avatarUrl]);
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
      expect((await call(api(), 'GET', '/profiles/Ann', { token: ben.token })).status).toBe(404);
      const friends = await call<{ incoming: unknown[] }>(api(), 'GET', '/friends', {
        token: ben.token,
      });
      expect(friends.body.incoming).toEqual([]);
      const free = await call(api(), 'GET', '/users/username-available?username=Ann');
      expect(free.body).toMatchObject({ available: true });
    });

    it('never deletes yourself, and says when there is no such player', async () => {
      const boss = await admin(api());
      expect(
        (await call(api(), 'DELETE', `/admin/users/${boss.user.id}`, { token: boss.token })).status,
      ).toBe(400);
      expect(
        (await call(api(), 'DELETE', `/admin/users/${NO_ONE}`, { token: boss.token })).status,
      ).toBe(404);
    });
  });

  describe('POST /admin/users/:id/reset-link', () => {
    it('makes a link that expires, and a new one keeps the old one working', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const first = await call<PasswordResetLink>(
        api(),
        'POST',
        `/admin/users/${ann.user.id}/reset-link`,
        { token: boss.token },
      );
      expect(first.status).toBe(201);
      expect(Date.parse(first.body.expiresAt)).toBeGreaterThan(Date.now());
      const second = await call<PasswordResetLink>(
        api(),
        'POST',
        `/admin/users/${ann.user.id}/reset-link`,
        { token: boss.token },
      );
      expect(second.body.token).not.toBe(first.body.token);
      for (const { body } of [first, second]) {
        const check = await call(api(), 'POST', '/auth/password-reset/check', {
          body: { token: body.token },
        });
        expect(check.status).toBe(200);
      }
    });

    it('says when there is no such player', async () => {
      const boss = await admin(api());
      const reply = await call(api(), 'POST', `/admin/users/${NO_ONE}/reset-link`, {
        token: boss.token,
      });
      expect(reply.status).toBe(404);
    });
  });
});
