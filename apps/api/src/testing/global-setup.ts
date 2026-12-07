import { migrateTestDatabase, testDatabaseUrl } from './test-database';

export default async function setup(): Promise<void> {
  const url = testDatabaseUrl();
  if (url === null) {
    if (process.env['CI']) throw new Error('CI needs TEST_DATABASE_URL for the API tests.');
    console.warn('No TEST_DATABASE_URL: the API tests that need a database are skipped.');
    return;
  }
  await migrateTestDatabase(url);
}
