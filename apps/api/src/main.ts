import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX } from '@blubbio/shared';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';
import { SocketAdapter } from './common/socket-adapter';
import { validationException } from './common/validation-errors';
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
  // A submitted game carries every input: more than the default 100 kB for long games.
  app.useBodyParser('json', { limit: '1mb' });
  app.enableShutdownHooks();

  app.setGlobalPrefix(API_PREFIX);
  app.use(cookieParser());
  const origins = corsOrigins();
  if (origins.length > 0) app.enableCors({ origin: origins, credentials: true });
  app.useWebSocketAdapter(new SocketAdapter(app, origins));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationException,
    }),
  );
  setupSwagger(app);
  // Every route is under /api, so the bare domain sends people to the API docs instead of a 404.
  app.use((request: Request, response: Response, next: NextFunction): void => {
    if (request.method === 'GET' && request.path === '/') response.redirect(`/${API_PREFIX}`);
    else next();
  });

  const port = Number(process.env['PORT'] ?? 3000);
  // All interfaces: inside the DigitalOcean container, not only localhost.
  await app.listen(port, '0.0.0.0');
  console.log(`API running on http://localhost:${port}/${API_PREFIX} (Swagger UI)`);
}

void bootstrap();
