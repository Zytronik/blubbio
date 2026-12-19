import { DataSource } from 'typeorm';
import { describe, expect, it } from 'vitest';
import { hasTestDatabase, testDatabaseUrl } from '../testing/test-database';
import { typeOrmOptions } from './typeorm-options';

describe.skipIf(!hasTestDatabase)('migrations', () => {
  it('build the schema the entities describe: a changed entity needs its migration', async () => {
    const dataSource = new DataSource(typeOrmOptions(testDatabaseUrl() ?? ''));
    await dataSource.initialize();
    const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
    await dataSource.destroy();
    expect(
      upQueries.map(({ query }) => query),
      'An entity changed without its migration: npm run migration:generate -w api -- src/database/migrations/<Name>',
    ).toEqual([]);
  });
});
