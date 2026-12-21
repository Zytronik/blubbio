import { DataSource, QueryFailedError } from 'typeorm';
import { typeOrmOptions } from '../database/typeorm-options';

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

export async function withTestDataSource<T>(
  run: (dataSource: DataSource) => Promise<T>,
): Promise<T> {
  const url = testDatabaseUrl();
  if (url === null) throw new Error('No TEST_DATABASE_URL.');
  const dataSource = new DataSource(typeOrmOptions(url));
  await dataSource.initialize();
  try {
    return await run(dataSource);
  } finally {
    await dataSource.destroy();
  }
}

export async function migrateTestDatabase(): Promise<void> {
  await withTestDataSource((dataSource) => dataSource.runMigrations());
}

async function emptyTables(dataSource: DataSource): Promise<void> {
  await dataSource.query('DELETE FROM "mode_settings" WHERE "saved_by" IS NOT NULL');
  await dataSource.query(
    `TRUNCATE "news", "friendships", "ranked_ratings", "solo_bests", "games", "replays",
      "refresh_tokens", "password_reset_tokens" CASCADE`,
  );
  await dataSource.query('DELETE FROM "users"');
}

const DEADLOCK = '40P01';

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
