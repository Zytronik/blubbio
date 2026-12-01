/**
 * A password reset link for a player, valid for 48 hours. There's no mail server: support sends it
 * back to the player who asked from their account's email.
 *
 *   npm run user:reset-link -w api -- <username or email>
 *
 * Runs against the database in `.env`. For production, set `DATABASE_URL_UNPOOLED` to its URL
 * for this one command: that variable wins over `DATABASE_URL`, and the shell's over `.env`'s.
 * The link points to `WEB_URL`, https://blubb.io unless set.
 */
import { normalizeEmail, usernameKey } from '@blubbio/shared';
import { issuePasswordResetToken, PASSWORD_RESET_TTL_MS } from '../src/auth/password-reset-tokens';
import { PasswordResetTokenEntity } from '../src/auth/password-reset-token.entity';
import dataSource from '../src/database/data-source';
import { UserEntity } from '../src/users/user.entity';

async function main(): Promise<void> {
  const [who = ''] = process.argv.slice(2);
  if (who.trim() === '')
    throw new Error('Usage: npm run user:reset-link -w api -- <username or email>');

  await dataSource.initialize();
  try {
    const users = dataSource.getRepository(UserEntity);
    const user = who.includes('@')
      ? await users.findOneBy({ email: normalizeEmail(who) ?? '' })
      : await users.findOneBy({ usernameKey: usernameKey(who) });
    if (!user) throw new Error(`No player "${who}".`);

    const token = await issuePasswordResetToken(
      dataSource.getRepository(PasswordResetTokenEntity),
      user.id,
    );
    const webUrl = (process.env['WEB_URL'] || 'https://blubb.io').replace(/\/$/, '');
    const hours = PASSWORD_RESET_TTL_MS / (60 * 60 * 1000);
    console.log(
      `Reset link for "${user.username}" (${user.email ?? 'no email'}), valid ${hours} h:`,
    );
    console.log(`${webUrl}/reset-password?token=${encodeURIComponent(token)}`);
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
