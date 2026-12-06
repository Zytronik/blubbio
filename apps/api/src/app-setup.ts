import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { API_PREFIX } from '@blubbio/shared';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import { SocketAdapter } from './common/socket-adapter';
import { validationException } from './common/validation-errors';
import { setupSwagger } from './swagger';

// Everything the app needs before it listens, in production and in tests alike.
export function configureApp(app: NestExpressApplication, origins: string[]): void {
  // A submitted game carries every input: more than the default 100 kB for long games.
  app.useBodyParser('json', { limit: '1mb' });
  app.setGlobalPrefix(API_PREFIX);
  app.use(cookieParser());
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
}
