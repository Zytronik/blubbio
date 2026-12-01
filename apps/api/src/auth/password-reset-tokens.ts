import type { Repository } from 'typeorm';
import { createSecretToken } from '../common/secret-token';
import type { PasswordResetTokenEntity } from './password-reset-token.entity';

/** Long enough for support's reply to be read the next day. */
export const PASSWORD_RESET_TTL_MS = 48 * 60 * 60 * 1000;

/**
 * A new reset token (`<id>.<secret>`) for the user; older ones stay valid until used or expired.
 * Shared by the API and the `user:reset-link` script, which runs outside Nest.
 */
export async function issuePasswordResetToken(
  tokens: Repository<PasswordResetTokenEntity>,
  userId: string,
): Promise<string> {
  const created = createSecretToken();
  await tokens.insert({
    id: created.id,
    userId,
    tokenHash: created.secretHash,
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
  });
  return created.token;
}
