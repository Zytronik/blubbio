import type { Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterAll, beforeAll, beforeEach, vi } from 'vitest';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DataSource } from 'typeorm';
import { configureApp } from '../app-setup';
import { AppModule } from '../app.module';
import { BlobStorage } from '../common/blob-storage';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { resetDatabase, testDatabaseUrl } from './test-database';

export const MCP_TEST_TOKEN = 'an MCP token only the tests use';

export class FakeBlobStorage {
  readonly files = new Map<string, string>();
  readonly removed: string[] = [];

  upload(path: string, _data: Buffer, contentType: string): Promise<string> {
    const url = `https://blob.test/${path}-${this.files.size + this.removed.length}`;
    this.files.set(url, contentType);
    return Promise.resolve(url);
  }

  remove(url: string): Promise<void> {
    this.files.delete(url);
    this.removed.push(url);
    return Promise.resolve();
  }
}

export interface TestApi {
  url: string;
  dataSource: DataSource;
  uploads: FakeBlobStorage;
  reset(): Promise<void>;
  close(): Promise<void>;
  service<T>(type: Type<T>): T;
}

export async function startTestApi(): Promise<TestApi> {
  const databaseUrl = testDatabaseUrl();
  if (databaseUrl === null) throw new Error('No TEST_DATABASE_URL.');
  Object.assign(process.env, {
    DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: 'a test secret, long enough for HS256 and never used elsewhere',
    COOKIE_SECURE: 'false',
    BLOB_READ_WRITE_TOKEN: 'test',
    MCP_TOKEN: MCP_TEST_TOKEN,
  });
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: false });
  configureApp(app, []);
  const uploads = new FakeBlobStorage();
  vi.spyOn(BlobStorage.prototype, 'upload').mockImplementation((...args) =>
    uploads.upload(...args),
  );
  vi.spyOn(BlobStorage.prototype, 'remove').mockImplementation((url) => uploads.remove(url));
  await app.listen(0, '127.0.0.1');
  const dataSource = app.get(DataSource);
  const gameSettings = app.get(GameSettingsService);
  const reset = async (): Promise<void> => {
    uploads.files.clear();
    uploads.removed.length = 0;
    await resetDatabase(dataSource);
    await gameSettings.onModuleInit();
  };
  await reset();
  return {
    url: (await app.getUrl()).replace(/\/$/, ''),
    dataSource,
    uploads,
    reset,
    close: (): Promise<void> => app.close(),
    service: <T>(type: Type<T>): T => app.get(type),
  };
}

export function useTestApi(): () => TestApi {
  let api: TestApi | null = null;
  beforeAll(async () => {
    api = await startTestApi();
  });
  beforeEach(async () => {
    await api?.reset();
  });
  afterAll(async () => {
    await api?.close();
  });
  return (): TestApi => {
    if (api === null) throw new Error('The test API has not started.');
    return api;
  };
}
