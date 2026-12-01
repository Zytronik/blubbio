import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * Tokens handed to the browser are `<id>.<secret>`: the id finds the row, and only a sha256 of the
 * secret is stored, so a database leak can't be replayed. Refresh and reset tokens alike.
 */
export interface StoredToken {
  id: string;
  userId: string;
  /** sha256 hex */
  tokenHash: string;
  expiresAt: Date;
}

function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}

/** `token` goes to the player, `row` into the database. */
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

export function parseSecretToken(token: string): { id: string; secret: string } | null {
  const [id, secret, ...rest] = token.split('.');
  if (!id || !secret || rest.length > 0) return null;
  return { id, secret };
}

/** Not expired, and the secret is the one stored. */
export function isLiveToken(stored: StoredToken, secret: string): boolean {
  if (stored.expiresAt.getTime() <= Date.now()) return false;
  const expected = Buffer.from(stored.tokenHash, 'hex');
  const actual = Buffer.from(hashSecret(secret), 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
