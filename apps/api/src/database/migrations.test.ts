import { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { hasTestDatabase, testDatabaseUrl } from '../testing/test-database';
import { typeOrmOptions } from './typeorm-options';

describe.skipIf(!hasTestDatabase)('migrations', () => {
  it('build the schema the entities describe: a changed entity needs its migration', async () => {
    const url = testDatabaseUrl();
    if (url === null) throw new Error('No TEST_DATABASE_URL.');
    const dataSource = new DataSource(typeOrmOptions(url));
    await dataSource.initialize();
    try {
      const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
      expect(
        upQueries.map(({ query }) => query),
        'An entity changed without its migration: npm run migration:generate -w api -- src/database/migrations/<Name>',
      ).toEqual([]);
    } finally {
      await dataSource.destroy();
    }
  });
});
