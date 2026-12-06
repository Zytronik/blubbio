import { JwtService } from '@nestjs/jwt';
import { describe, expect, it } from 'vitest';
import { admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { type Route, httpRoutes } from '../testing/routes';
import { useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

// What anyone may call without logging in. A route missing from here without a guard fails.
const PUBLIC = [
  'GET /game-settings/:mode/:variant',
  'GET /health',
  'GET /users/username-available',
  'POST /auth/guest',
  'POST /auth/login',
  'POST /auth/logout',
  'POST /auth/password-reset',
  'POST /auth/password-reset/check',
  'POST /auth/refresh',
  'POST /auth/register',
];

// Guards run before parameters are read, so any well-formed values do.
function pathFor(route: Route): string {
  return route.path
    .replace(':id', '00000000-0000-4000-8000-000000000000')
    .replace(':mode', 'sprint')
    .replace(':variant', 'standard')
    .replace(':username', 'Nobody');
}

function forged(secret: string, exp: number): string {
  const payload = { sub: 'someone', username: 'Someone', role: 'admin', country: null, exp };
  return new JwtService({ secret }).sign(payload);
}

describe.skipIf(!hasTestDatabase)('access to every route', () => {
  const api = useTestApi();

  it('leaves only the routes listed as public without a guard', async () => {
    const open = (await httpRoutes())
      .filter((route) => route.access === 'public')
      .map((route) => route.name);
    expect(open).toEqual(PUBLIC.toSorted());
  });

  it('turns away a missing, made-up, forged or expired token', async () => {
    const later = Math.floor(Date.now() / 1000) + 600;
    const secret = process.env['JWT_ACCESS_SECRET'] ?? '';
    const tokens = [
      undefined,
      'nonsense',
      forged('not the secret', later),
      forged(secret, Math.floor(Date.now() / 1000) - 1),
    ];
    for (const route of await httpRoutes()) {
      if (route.access === 'public') continue;
      for (const token of tokens) {
        const reply = await call(api(), route.method, pathFor(route), { token });
        expect(reply.status, `${route.name} with ${token ?? 'no token'}`).toBe(401);
      }
    }
  });

  it('turns guests away from what needs an account', async () => {
    const { accessToken } = await guest(api(), 'Kim');
    for (const route of await httpRoutes()) {
      if (route.access !== 'usersOnly' && route.access !== 'adminOnly') continue;
      const reply = await call(api(), route.method, pathFor(route), { token: accessToken });
      expect(reply.status, route.name).toBe(403);
    }
  });

  it('turns players away from the admin routes, and lets admins in', async () => {
    const ann = await register(api(), 'Ann');
    const boss = await admin(api());
    for (const route of await httpRoutes()) {
      if (route.access !== 'adminOnly') continue;
      const player = await call(api(), route.method, pathFor(route), { token: ann.token });
      expect(player.status, route.name).toBe(403);
      const allowed = await call(api(), route.method, pathFor(route), { token: boss.token });
      expect([401, 403], route.name).not.toContain(allowed.status);
    }
  });
});
