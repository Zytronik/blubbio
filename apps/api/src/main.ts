import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX } from '@blubbio/shared';
import { configureApp } from './app-setup';
import { AppModule } from './app.module';
import { corsOrigins } from './common/web-addresses';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();
  configureApp(app, corsOrigins());

  const port = Number(process.env['PORT'] ?? 3000);
  await app.listen(port, '0.0.0.0');
  console.log(`API running on http://localhost:${port}/${API_PREFIX} (Swagger UI)`);
}

void bootstrap();
