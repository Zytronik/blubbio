import dataSource from './database/data-source';

async function migrateAndStart(): Promise<void> {
  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
  await import('./main.js');
}

migrateAndStart().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
