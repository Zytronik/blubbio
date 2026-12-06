import { DataSource, QueryFailedError } from 'typeorm';
import { typeOrmOptions } from '../database/typeorm-options';

// Tests empty the database between tests, so they only ever run on one named for it.
export function testDatabaseUrl(): string | null {
  const url = process.env['TEST_DATABASE_URL'];
  if (url === undefined || url === '') return null;
  const name = new URL(url).pathname.slice(1);
  if (!name.includes('test')) {
    throw new Error(`TEST_DATABASE_URL must name a test database, not "${name}".`);
  }
  return url;
}

export const hasTestDatabase = testDatabaseUrl() !== null;

export async function migrateTestDatabase(url: string): Promise<void> {
  const dataSource = new DataSource(typeOrmOptions(url));
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}

// Back to just after the migrations: their game settings stay, everything else goes.
async function emptyTables(dataSource: DataSource): Promise<void> {
  await dataSource.query('DELETE FROM "mode_settings" WHERE "saved_by" IS NOT NULL');
  await dataSource.query(
    `TRUNCATE "news", "friendships", "ranked_ratings", "solo_bests", "games", "replays",
      "refresh_tokens", "password_reset_tokens" CASCADE`,
  );
  await dataSource.query('DELETE FROM "users"');
}

const DEADLOCK = '40P01';

// A match the last test left saves itself in the background and can deadlock with the
// emptying: Postgres ends one of the two, so emptying again is enough.
export async function resetDatabase(dataSource: DataSource): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await emptyTables(dataSource);
      return;
    } catch (error: unknown) {
      const code =
        error instanceof QueryFailedError ? Reflect.get(error.driverError, 'code') : null;
      if (code !== DEADLOCK || attempt === 3) throw error;
    }
  }
}
