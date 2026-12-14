import type {
  AuthSession,
  Passkey,
  PasskeyAddOptions,
  PasskeySignInOptions,
} from '@blubbio/shared';
import { verifyAuthenticationResponse, verifyRegistrationResponse } from '@simplewebauthn/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { type Account, admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

vi.mock('@simplewebauthn/server', async (original) => ({
  ...(await original<typeof import('@simplewebauthn/server')>()),
  verifyRegistrationResponse: vi.fn(),
  verifyAuthenticationResponse: vi.fn(),
}));

function registration(id: string): object {
  return {
    id,
    rawId: id,
    type: 'public-key',
    response: { clientDataJSON: 'data', attestationObject: 'attestation' },
    clientExtensionResults: {},
  };
}

function assertion(id: string): object {
  return {
    id,
    rawId: id,
    type: 'public-key',
    response: { clientDataJSON: 'data', authenticatorData: 'data', signature: 'signature' },
    clientExtensionResults: {},
  };
}

describe.skipIf(!hasTestDatabase)('passkeys', () => {
  const api = useTestApi();

  beforeEach(() => {
    vi.mocked(verifyRegistrationResponse).mockImplementation(async ({ response }) => ({
      verified: true,
      registrationInfo: {
        credential: { id: response.id, publicKey: new Uint8Array([1, 2, 3]), counter: 0 },
      } as never,
    }));
    vi.mocked(verifyAuthenticationResponse).mockResolvedValue({
      verified: true,
      authenticationInfo: { newCounter: 1 } as never,
    });
  });

  async function addOptions(account: Account): Promise<PasskeyAddOptions> {
    const reply = await call<PasskeyAddOptions>(api(), 'POST', '/users/me/passkeys/options', {
      token: account.token,
    });
    expect(reply.status).toBe(200);
    return reply.body;
  }

  async function add(account: Account, id = 'cred-1', name = 'MacBook'): Promise<Passkey> {
    const { token } = await addOptions(account);
    const reply = await call<Passkey>(api(), 'POST', '/users/me/passkeys', {
      token: account.token,
      body: { token, name, response: registration(id) },
    });
    expect(reply.status).toBe(201);
    return reply.body;
  }

  async function signIn(
    id: string,
  ): Promise<{ status: number; body: AuthSession; refreshCookie: string | null }> {
    const { token } = (await call<PasskeySignInOptions>(api(), 'POST', '/auth/passkeys/options'))
      .body;
    return call<AuthSession>(api(), 'POST', '/auth/passkeys/login', {
      body: { token, response: assertion(id) },
    });
  }

  describe('POST /users/me/passkeys/options', () => {
    it('gives a registered player options for this site, without their other passkeys', async () => {
      const ann = await register(api(), 'Ann');
      await add(ann, 'cred-1');
      const { token, options } = await addOptions(ann);
      expect(token).toEqual(expect.any(String));
      expect(options).toMatchObject({
        rp: { id: 'blubb.io', name: 'blubb.io' },
        user: { name: 'Ann' },
        excludeCredentials: [expect.objectContaining({ id: 'cred-1' })],
      });
    });

    it('refuses guests', async () => {
      const kim = await guest(api(), 'Kim');
      const reply = await call(api(), 'POST', '/users/me/passkeys/options', {
        token: kim.accessToken,
      });
      expect(reply.status).toBe(403);
    });
  });

  describe('POST /users/me/passkeys', () => {
    it("adds a passkey once the browser's answer checks out", async () => {
      const ann = await register(api(), 'Ann');
      const { token, options } = await addOptions(ann);
      const reply = await call<Passkey>(api(), 'POST', '/users/me/passkeys', {
        token: ann.token,
        body: { token, name: '  MacBook ', response: registration('cred-1') },
      });
      expect(reply.status).toBe(201);
      expect(reply.body).toMatchObject({ name: 'MacBook', lastUsedAt: null });
      expect(vi.mocked(verifyRegistrationResponse).mock.calls[0]?.[0]).toMatchObject({
        expectedChallenge: options.challenge,
        expectedOrigin: 'https://blubb.io',
        expectedRPID: 'blubb.io',
      });
    });

    it("refuses a failed check, someone else's token, a blank name and the same passkey twice", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const send = async (account: Account, token: string, name = 'Key'): Promise<number> =>
        (
          await call(api(), 'POST', '/users/me/passkeys', {
            token: account.token,
            body: { token, name, response: registration('cred-1') },
          })
        ).status;
      const { token } = await addOptions(ann);
      expect(await send(ben, token)).toBe(400);
      expect(await send(ann, token, '')).toBe(400);
      expect(await send(ann, token, '   ')).toBe(400);
      vi.mocked(verifyRegistrationResponse).mockResolvedValueOnce({ verified: false });
      expect(await send(ann, token)).toBe(400);
      expect(await send(ann, token)).toBe(201);
      expect(await send(ann, (await addOptions(ann)).token)).toBe(409);
    });
  });

  describe('GET /users/me/passkeys', () => {
    it("lists a player's own passkeys, oldest first", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      await add(ann, 'cred-1', 'MacBook');
      await add(ann, 'cred-2', 'Phone');
      await add(ben, 'cred-3', 'Desktop');
      const reply = await call<Passkey[]>(api(), 'GET', '/users/me/passkeys', { token: ann.token });
      expect(reply.body.map(({ name }) => name)).toEqual(['MacBook', 'Phone']);
    });
  });

  describe('PATCH /users/me/passkeys/:id', () => {
    it("renames a player's own passkey, and nobody else's", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const passkey = await add(ann);
      const rename = (account: Account, name: string): Promise<{ status: number }> =>
        call(api(), 'PATCH', `/users/me/passkeys/${passkey.id}`, {
          token: account.token,
          body: { name },
        });
      expect(await rename(ann, 'Work laptop')).toMatchObject({ status: 200 });
      expect((await rename(ben, 'Mine')).status).toBe(404);
      expect((await rename(ann, '')).status).toBe(400);
      expect((await rename(ann, '   ')).status).toBe(400);
    });
  });

  describe('DELETE /users/me/passkeys/:id', () => {
    it("removes a player's own passkey, which then signs in no more", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const passkey = await add(ann);
      const remove = (account: Account): Promise<{ status: number }> =>
        call(api(), 'DELETE', `/users/me/passkeys/${passkey.id}`, { token: account.token });
      expect((await remove(ben)).status).toBe(404);
      expect((await remove(ann)).status).toBe(204);
      expect((await signIn('cred-1')).status).toBe(401);
    });
  });

  describe('POST /auth/passkeys/options', () => {
    it('gives anyone options to sign in with a passkey of this site', async () => {
      const reply = await call<PasskeySignInOptions>(api(), 'POST', '/auth/passkeys/options');
      expect(reply.status).toBe(200);
      expect(reply.body.options).toMatchObject({ rpId: 'blubb.io' });
    });
  });

  describe('POST /auth/passkeys/login', () => {
    it('signs in like a password does, and notes when the passkey was used', async () => {
      const ann = await register(api(), 'Ann');
      await add(ann);
      const reply = await signIn('cred-1');
      expect(reply.status).toBe(200);
      expect(reply.body.user).toMatchObject({ username: 'Ann', role: 'user' });
      expect(reply.refreshCookie).toEqual(expect.any(String));
      const listed = await call<Passkey[]>(api(), 'GET', '/users/me/passkeys', {
        token: ann.token,
      });
      expect(listed.body[0]?.lastUsedAt).toEqual(expect.any(String));
    });

    it('refuses unknown passkeys, failed checks, banned accounts and an add token', async () => {
      const ann = await register(api(), 'Ann');
      await add(ann);
      expect((await signIn('cred-9')).status).toBe(401);
      vi.mocked(verifyAuthenticationResponse).mockResolvedValueOnce({ verified: false } as never);
      expect((await signIn('cred-1')).status).toBe(401);
      const { token } = await addOptions(ann);
      const borrowed = await call(api(), 'POST', '/auth/passkeys/login', {
        body: { token, response: assertion('cred-1') },
      });
      expect(borrowed.status).toBe(400);
      const boss = await admin(api());
      await call(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, { token: boss.token });
      expect((await signIn('cred-1')).status).toBe(403);
    });

    it("forgets a deleted account's passkeys", async () => {
      const ann = await register(api(), 'Ann');
      await add(ann);
      const boss = await admin(api());
      await call(api(), 'DELETE', `/admin/users/${ann.user.id}`, { token: boss.token });
      expect((await signIn('cred-1')).status).toBe(401);
      const left = await api().dataSource.query('SELECT count(*)::int AS n FROM passkeys');
      expect(left).toEqual([{ n: 0 }]);
    });
  });
});
