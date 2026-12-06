import type { AuthSession, SessionUser } from '@blubbio/shared';
import { call } from './http';
import type { TestApi } from './test-api';

export const PASSWORD = 'correct horse';

export interface Account {
  user: SessionUser;
  token: string;
  // The refresh cookie, as a Cookie header sends it
  cookie: string;
}

export async function register(
  api: TestApi,
  username: string,
  email: string | null = null,
): Promise<Account> {
  const reply = await call<AuthSession>(api, 'POST', '/auth/register', {
    body: { username, password: PASSWORD, email },
  });
  if (reply.status !== 201 || !reply.refreshCookie) {
    throw new Error(
      `Registering ${username} failed: ${reply.status} ${JSON.stringify(reply.body)}`,
    );
  }
  return { user: reply.body.user, token: reply.body.accessToken, cookie: reply.refreshCookie };
}

export async function login(api: TestApi, username: string, password = PASSWORD): Promise<Account> {
  const reply = await call<AuthSession>(api, 'POST', '/auth/login', {
    body: { username, password },
  });
  if (reply.status !== 200 || !reply.refreshCookie) {
    throw new Error(`Logging in ${username} failed: ${reply.status} ${JSON.stringify(reply.body)}`);
  }
  return { user: reply.body.user, token: reply.body.accessToken, cookie: reply.refreshCookie };
}

// Admins are made in the database, as `npm run user:create` makes no admins either.
export async function admin(api: TestApi, username = 'Boss'): Promise<Account> {
  await register(api, username);
  await api.dataSource.query(`UPDATE "users" SET "role" = 'admin' WHERE "username" = $1`, [
    username,
  ]);
  return login(api, username);
}

export async function guest(api: TestApi, name: string | null = null): Promise<AuthSession> {
  const reply = await call<AuthSession>(api, 'POST', '/auth/guest', { body: { name } });
  if (reply.status !== 200) throw new Error(`Guest failed: ${reply.status}`);
  return reply.body;
}
