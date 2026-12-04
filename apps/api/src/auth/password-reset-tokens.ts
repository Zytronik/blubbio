import type { PasswordResetLink } from '@blubbio/shared';
import type { Repository } from 'typeorm';
import { createStoredToken } from '../common/secret-token';
import type { PasswordResetTokenEntity } from './password-reset-token.entity';

export const PASSWORD_RESET_TTL_MS = 48 * 60 * 60 * 1000;

export async function issuePasswordResetToken(
  tokens: Repository<PasswordResetTokenEntity>,
  userId: string,
): Promise<PasswordResetLink> {
  const { token, row } = createStoredToken(userId, PASSWORD_RESET_TTL_MS);
  await tokens.insert(row);
  return { token, expiresAt: row.expiresAt.toISOString() };
}
