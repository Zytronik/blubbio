import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { typeOrmOptions } from './typeorm-options';

if (existsSync('.env')) process.loadEnvFile('.env');

const url = process.env['DATABASE_URL_UNPOOLED'] || process.env['DATABASE_URL'];
if (!url) throw new Error('DATABASE_URL is not set');

export default new DataSource(typeOrmOptions(url));
