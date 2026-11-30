import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX } from '@blubbio/shared';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { setupSwagger } from './swagger';

/** Comma-separated in `CORS_ORIGINS`; none locally, where the dev server proxies the API. */
function corsOrigins(): string[] {
  return (process.env['CORS_ORIGINS'] ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableShutdownHooks();

  app.setGlobalPrefix(API_PREFIX);
  app.use(cookieParser());
  const origins = corsOrigins();
  if (origins.length > 0) app.enableCors({ origin: origins, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  setupSwagger(app);

  const port = Number(process.env['PORT'] ?? 3000);
  // All interfaces: inside the DigitalOcean container, not only localhost.
  await app.listen(port, '0.0.0.0');
  console.log(`API running on http://localhost:${port}/${API_PREFIX} (Swagger UI)`);
}

void bootstrap();
