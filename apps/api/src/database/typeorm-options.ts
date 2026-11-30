import { join } from 'node:path';
import type { DataSourceOptions } from 'typeorm';

/** Every entity, listed explicitly. */
export const ENTITIES: NonNullable<DataSourceOptions['entities']> = [];

/** SSL comes from the connection string (`?sslmode=require` on Neon), so a local Postgres works. */
export function typeOrmOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    // .ts when the CLI runs through ts-node, .js in the build.
    migrations: [join(__dirname, 'migrations', __filename.endsWith('.ts') ? '*.ts' : '*.js')],
    synchronize: false,
  };
}
