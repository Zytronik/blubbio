import type { Repository } from 'typeorm';
import { createStoredToken } from '../common/secret-token';
import type { PasswordResetTokenEntity } from './password-reset-token.entity';

/** Long enough for support's reply to be read the next day. */
export const PASSWORD_RESET_TTL_MS = 48 * 60 * 60 * 1000;

/** For the `user:reset-link` script; older links stay valid until used or expired. */
export async function issuePasswordResetToken(
  tokens: Repository<PasswordResetTokenEntity>,
  userId: string,
): Promise<string> {
  const { token, row } = createStoredToken(userId, PASSWORD_RESET_TTL_MS);
  await tokens.insert(row);
  return token;
}
