import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX } from '@blubbio/shared';
import { configureApp } from './app-setup';
import { AppModule } from './app.module';

function corsOrigins(): string[] {
  return (process.env['CORS_ORIGINS'] ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  configureApp(app, corsOrigins());

  const port = Number(process.env['PORT'] ?? 3000);
  // All interfaces: inside the DigitalOcean container, not only localhost.
  await app.listen(port, '0.0.0.0');
  console.log(`API running on http://localhost:${port}/${API_PREFIX} (Swagger UI)`);
}

void bootstrap();
