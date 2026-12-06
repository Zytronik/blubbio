import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

export interface StoredToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

export function createStoredToken(
  userId: string,
  ttlMs: number,
): { token: string; row: StoredToken } {
  const id = randomUUID();
  const secret = randomBytes(32).toString('base64url');
  return {
    token: `${id}.${secret}`,
    row: { id, userId, tokenHash: hashSecret(secret), expiresAt: new Date(Date.now() + ttlMs) },
  };
}

// Ids are the UUIDs createStoredToken makes: anything else isn't one of ours, and would make the
// database refuse the lookup instead of finding nothing.
const TOKEN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseSecretToken(token: string): { id: string; secret: string } | null {
  const [id, secret, ...rest] = token.split('.');
  if (!id || !secret || rest.length > 0 || !TOKEN_ID.test(id)) return null;
  return { id, secret };
}

export function isLiveToken(stored: StoredToken, secret: string): boolean {
  if (stored.expiresAt.getTime() <= Date.now()) return false;
  const expected = Buffer.from(stored.tokenHash, 'hex');
  const actual = Buffer.from(hashSecret(secret), 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
