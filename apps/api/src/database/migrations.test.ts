import { describe, expect, it } from 'vitest';
import { hasTestDatabase, withTestDataSource } from '../testing/test-database';

const DRIFT = `The entities and the migrations disagree. A test database left over from another
branch drifts the same way, so drop and create the database TEST_DATABASE_URL names and run again.
If it is up to date, an entity changed without its migration:
npm run migration:generate -w api -- src/database/migrations/<Name>`;

describe.skipIf(!hasTestDatabase)('migrations', () => {
  it('build the schema the entities describe: a changed entity needs its migration', async () => {
    await withTestDataSource(async (dataSource) => {
      const { upQueries } = await dataSource.driver.createSchemaBuilder().log();
      expect(
        upQueries.map(({ query }) => query),
        DRIFT,
      ).toEqual([]);
    });
  });
});
