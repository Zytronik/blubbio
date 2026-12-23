import type {
  AuthSession,
  PasswordResetCheck,
  PasswordResetLink,
  SessionUser,
} from '@blubbio/shared';
import { describe, expect, it, vi } from 'vitest';
import { PASSWORD, admin, login, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type TestApi, useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';
import { DataSource } from 'typeorm';
import { Players } from '../users/players';
import { MAX_FAILED_LOGINS } from './login-limit';
import { RefreshTokenEntity } from './refresh-token.entity';

async function resetToken(api: TestApi, user: SessionUser): Promise<string> {
  const boss = await admin(api);
  const reply = await call<PasswordResetLink>(api, 'POST', `/admin/users/${user.id}/reset-link`, {
    token: boss.token,
  });
  return reply.body.token;
}

describe.skipIf(!hasTestDatabase)('auth', () => {
  const api = useTestApi();

  describe('POST /auth/register', () => {
    it('makes an account, a session and an httpOnly refresh cookie on /api/auth', async () => {
      const response = await fetch(`${api().url}/api/auth/register`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: '  Ann ', password: PASSWORD, email: 'ann@example.com' }),
      });
      expect(response.status).toBe(201);
      const session = (await response.json()) as AuthSession;
      expect(session.user).toMatchObject({ username: 'Ann', role: 'user', country: null });
      expect(session.accessToken).toEqual(expect.any(String));
      const cookie = response.headers.getSetCookie().join(';');
      expect(cookie).toMatch(/blubbio_refresh=[^;]+/);
      expect(cookie).toMatch(/HttpOnly/i);
      expect(cookie).toMatch(/Path=\/api\/auth/i);
    });

    it('takes no email at all, or an empty one', async () => {
      for (const [username, email] of [
        ['Ann', null],
        ['Ben', ''],
      ] as const) {
        const reply = await call(api(), 'POST', '/auth/register', {
          body: { username, password: PASSWORD, email },
        });
        expect(reply.status).toBe(201);
      }
      const omitted = await call(api(), 'POST', '/auth/register', {
        body: { username: 'Cid', password: PASSWORD },
      });
      expect(omitted.status).toBe(201);
    });

    it('refuses a username taken in any letter case', async () => {
      await register(api(), 'Ann');
      const reply = await call(api(), 'POST', '/auth/register', {
        body: { username: 'aNN', password: PASSWORD },
      });
      expect(reply).toMatchObject({ status: 409, body: { message: 'That username is taken.' } });
    });

    it('refuses an email that has an account already', async () => {
      await register(api(), 'Ann', 'ann@example.com');
      const reply = await call(api(), 'POST', '/auth/register', {
        body: { username: 'Ben', password: PASSWORD, email: 'ann@example.com' },
      });
      expect(reply.status).toBe(409);
    });

    it.each([
      ['a one-letter username', { username: 'A' }],
      ['a 16-letter username', { username: 'A'.repeat(16) }],
      ['spaces inside', { username: 'Ann Lee' }],
      ['other characters', { username: 'Ann!' }],
      ['the guest prefix', { username: 'Guest-Ann' }],
      ['the guest prefix in other case', { username: 'gUEST-Ann' }],
      ['a 7-character password', { password: 'x'.repeat(7) }],
      ['a 73-character password', { password: 'x'.repeat(73) }],
      ['a malformed email', { email: 'not-an-email' }],
      ['a number for a username', { username: 42 }],
      ['an unknown field', { role: 'admin' }],
    ])('refuses %s', async (_case, change) => {
      const reply = await call(api(), 'POST', '/auth/register', {
        body: { username: 'Ann', password: PASSWORD, ...change },
      });
      expect(reply.status).toBe(400);
    });

    it('refuses an empty request', async () => {
      expect((await call(api(), 'POST', '/auth/register')).status).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    it('logs in with the username in any letter case', async () => {
      const { user } = await register(api(), 'Ann');
      const reply = await call<AuthSession>(api(), 'POST', '/auth/login', {
        body: { username: 'ANN', password: PASSWORD },
      });
      expect(reply.status).toBe(200);
      expect(reply.body.user.id).toBe(user.id);
      expect(reply.refreshCookie).toMatch(/^blubbio_refresh=.+/);
    });

    it('says the same for a wrong password and an unknown player', async () => {
      await register(api(), 'Ann');
      const wrong = await call(api(), 'POST', '/auth/login', {
        body: { username: 'Ann', password: 'wrong password' },
      });
      const unknown = await call(api(), 'POST', '/auth/login', {
        body: { username: 'Nobody', password: PASSWORD },
      });
      expect(wrong).toMatchObject({ status: 401 });
      expect(unknown).toMatchObject({ status: 401, body: wrong.body });
    });

    it('stops a network that keeps guessing, without locking the player out', async () => {
      await register(api(), 'Ann');
      const from = { 'do-connecting-ip': '203.0.113.7' };
      const guess = { username: 'Ann', password: 'wrong password' };
      for (let attempt = 0; attempt < MAX_FAILED_LOGINS; attempt++) {
        const reply = await call(api(), 'POST', '/auth/login', { headers: from, body: guess });
        expect(reply.status).toBe(401);
      }
      const stopped = await call(api(), 'POST', '/auth/login', {
        headers: from,
        body: { username: 'Ann', password: PASSWORD },
      });
      expect(stopped).toMatchObject({
        status: 429,
        body: { message: 'Too many failed logins. Try again in a few minutes.' },
      });
      await login(api(), 'Ann');
    });

    it('turns away a banned player', async () => {
      const { user } = await register(api(), 'Ann');
      await api().dataSource.query(`UPDATE "users" SET "banned_at" = NOW() WHERE "id" = $1`, [
        user.id,
      ]);
      const reply = await call(api(), 'POST', '/auth/login', {
        body: { username: 'Ann', password: PASSWORD },
      });
      expect(reply.status).toBe(403);
    });

    it.each([
      ['a missing password', { username: 'Ann' }],
      ['a too long username', { username: 'A'.repeat(16), password: PASSWORD }],
      ['a too long password', { username: 'Ann', password: 'x'.repeat(73) }],
    ])('refuses %s', async (_case, body) => {
      expect((await call(api(), 'POST', '/auth/login', { body })).status).toBe(400);
    });
  });

  describe('POST /auth/guest', () => {
    it('makes a guest with the chosen name and no refresh cookie', async () => {
      const reply = await call<AuthSession>(api(), 'POST', '/auth/guest', {
        body: { name: ' Kim ' },
      });
      expect(reply.status).toBe(200);
      expect(reply.body.user).toMatchObject({ username: 'Guest-Kim', role: 'guest' });
      expect(reply.body.user.id).toMatch(/^guest:/);
      expect(reply.refreshCookie).toBeNull();
    });

    it('names a guest who chose no name', async () => {
      for (const name of [null, '', '   ']) {
        const reply = await call<AuthSession>(api(), 'POST', '/auth/guest', { body: { name } });
        expect(reply.status).toBe(200);
        expect(reply.body.user.username).toMatch(/^Guest-.+/);
      }
    });

    it.each([['A b'], ['A'.repeat(16)], ['Kim!']])('refuses the name "%s"', async (name) => {
      expect((await call(api(), 'POST', '/auth/guest', { body: { name } })).status).toBe(400);
    });
  });

  describe('POST /auth/refresh', () => {
    it('gives a new session and a new cookie, and the old cookie stops working', async () => {
      const ann = await register(api(), 'Ann');
      const first = await call<AuthSession>(api(), 'POST', '/auth/refresh', { cookie: ann.cookie });
      expect(first.status).toBe(200);
      expect(first.body.user.id).toBe(ann.user.id);
      expect(first.refreshCookie).toMatch(/^blubbio_refresh=.+/);
      expect(first.refreshCookie).not.toBe(ann.cookie);

      const reused = await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie });
      expect(reused.status).toBe(401);
      const next = await call(api(), 'POST', '/auth/refresh', {
        cookie: first.refreshCookie ?? '',
      });
      expect(next.status).toBe(200);
    });

    it('clears the cookie without one, or with a made-up one', async () => {
      for (const cookie of [undefined, 'blubbio_refresh=nonsense', 'blubbio_refresh=a.b']) {
        const reply = await call(api(), 'POST', '/auth/refresh', { cookie });
        expect(reply.status).toBe(401);
        expect(reply.refreshCookie).toBe('');
      }
    });

    it('ends the session of a player banned since', async () => {
      const ann = await register(api(), 'Ann');
      await api().dataSource.query(`UPDATE "users" SET "banned_at" = NOW() WHERE "id" = $1`, [
        ann.user.id,
      ]);
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
    });

    it('ends the session of a deleted account', async () => {
      const ann = await register(api(), 'Ann');
      await api().dataSource.query(`DELETE FROM "users" WHERE "id" = $1`, [ann.user.id]);
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
    });

    it('turns down an expired session', async () => {
      const ann = await register(api(), 'Ann');
      await api().dataSource.query(
        `UPDATE "refresh_tokens" SET "expires_at" = NOW() - interval '1 second'`,
      );
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
    });

    it('keeps every device of a player logged in on its own', async () => {
      const phone = await register(api(), 'Ann');
      const laptop = await login(api(), 'Ann');
      await call(api(), 'POST', '/auth/logout', { cookie: phone.cookie });
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: laptop.cookie })).status).toBe(
        200,
      );
    });

    it('renews a refresh that races another tab refreshing the same session', async () => {
      const ann = await register(api(), 'Ann');
      const refreshTokens = api().service(DataSource).getRepository(RefreshTokenEntity);
      const find = refreshTokens.findOneBy.bind(refreshTokens);
      const spy = vi.spyOn(refreshTokens, 'findOneBy').mockImplementation(async (where) => {
        const stored = await find(where);
        spy.mockRestore();
        const otherTab = await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie });
        expect(otherTab.status).toBe(200);
        return stored;
      });

      const attempt = await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie });
      expect(attempt.status).toBe(200);
    });
  });

  describe('POST /auth/logout', () => {
    it('clears the cookie and ends that session', async () => {
      const ann = await register(api(), 'Ann');
      const reply = await call(api(), 'POST', '/auth/logout', { cookie: ann.cookie });
      expect(reply).toMatchObject({ status: 204, refreshCookie: '' });
      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
    });

    it('is fine without a session, or with a made-up one', async () => {
      expect((await call(api(), 'POST', '/auth/logout')).status).toBe(204);
      const madeUp = await call(api(), 'POST', '/auth/logout', {
        cookie: 'blubbio_refresh=nonsense',
      });
      expect(madeUp.status).toBe(204);
    });
  });

  describe('POST /auth/password-reset/check', () => {
    it('names the player a live link is for', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const reply = await call<PasswordResetCheck>(api(), 'POST', '/auth/password-reset/check', {
        body: { token },
      });
      expect(reply).toMatchObject({ status: 200, body: { username: 'Ann' } });
    });

    it.each([['nonsense'], ['a.b'], ['x'.repeat(201)], ['']])(
      'refuses the token "%s"',
      async (token) => {
        const reply = await call(api(), 'POST', '/auth/password-reset/check', { body: { token } });
        expect(reply.status).toBe(400);
      },
    );

    it('refuses an expired link', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      await api().dataSource.query(
        `UPDATE "password_reset_tokens" SET "expires_at" = NOW() - interval '1 second'`,
      );
      const reply = await call(api(), 'POST', '/auth/password-reset/check', { body: { token } });
      expect(reply.status).toBe(400);
    });

    it('refuses a link whose secret is wrong', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const [id] = token.split('.');
      const reply = await call(api(), 'POST', '/auth/password-reset/check', {
        body: { token: `${id ?? ''}.wrongsecret` },
      });
      expect(reply.status).toBe(400);
    });
  });

  describe('POST /auth/password-reset', () => {
    it('sets the new password, uses the link up and logs out every device', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const reply = await call(api(), 'POST', '/auth/password-reset', {
        body: { token, password: 'a new password' },
      });
      expect(reply.status).toBe(204);

      expect((await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie })).status).toBe(401);
      const old = await call(api(), 'POST', '/auth/login', {
        body: { username: 'Ann', password: PASSWORD },
      });
      expect(old.status).toBe(401);
      await expect(login(api(), 'Ann', 'a new password')).resolves.toBeDefined();
      const again = await call(api(), 'POST', '/auth/password-reset', {
        body: { token, password: 'another password' },
      });
      expect(again.status).toBe(400);
    });

    it('lets only one of two requests at once use a link', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const replies = await Promise.all(
        ['first password', 'second password'].map((password) =>
          call(api(), 'POST', '/auth/password-reset', { body: { token, password } }),
        ),
      );
      expect(replies.map((reply) => reply.status).toSorted()).toEqual([204, 400]);
    });

    it('leaves no session from a login that was still running when it committed', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const players = api().service(Players);
      const named = players.named.bind(players);
      const spy = vi.spyOn(players, 'named').mockImplementation(async (username) => {
        const user = await named(username);
        spy.mockRestore();
        const reset = await call(api(), 'POST', '/auth/password-reset', {
          body: { token, password: 'a new password' },
        });
        expect(reset.status).toBe(204);
        return user;
      });

      const attempt = await call<AuthSession>(api(), 'POST', '/auth/login', {
        body: { username: 'Ann', password: PASSWORD },
      });
      expect(attempt.status).toBe(401);
      const renewed = await call(api(), 'POST', '/auth/refresh', {
        cookie: attempt.refreshCookie ?? ann.cookie,
      });
      expect(renewed.status).toBe(401);
    });

    it('leaves no session from a refresh that was still running when it committed', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const refreshTokens = api().service(DataSource).getRepository(RefreshTokenEntity);
      const find = refreshTokens.findOneBy.bind(refreshTokens);
      const spy = vi.spyOn(refreshTokens, 'findOneBy').mockImplementation(async (where) => {
        const stored = await find(where);
        spy.mockRestore();
        const reset = await call(api(), 'POST', '/auth/password-reset', {
          body: { token, password: 'a new password' },
        });
        expect(reset.status).toBe(204);
        return stored;
      });

      const attempt = await call(api(), 'POST', '/auth/refresh', { cookie: ann.cookie });
      expect(attempt.status).toBe(401);
      const renewed = await call(api(), 'POST', '/auth/refresh', {
        cookie: attempt.refreshCookie ?? ann.cookie,
      });
      expect(renewed.status).toBe(401);
    });

    it('refuses a password that is too short, and keeps the link', async () => {
      const ann = await register(api(), 'Ann');
      const token = await resetToken(api(), ann.user);
      const short = await call(api(), 'POST', '/auth/password-reset', {
        body: { token, password: 'short' },
      });
      expect(short.status).toBe(400);
      const check = await call(api(), 'POST', '/auth/password-reset/check', { body: { token } });
      expect(check.status).toBe(200);
    });

    it('refuses a made-up link', async () => {
      const reply = await call(api(), 'POST', '/auth/password-reset', {
        body: { token: 'made.up', password: 'a new password' },
      });
      expect(reply.status).toBe(400);
    });
  });
});
