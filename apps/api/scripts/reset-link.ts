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
