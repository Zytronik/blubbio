import type { ConfigService } from '@nestjs/config';
import { API_PREFIX, isRecord } from '@blubbio/shared';
import type { CookieOptions, Request, Response } from 'express';
import { REFRESH_TOKEN_TTL_MS } from './token.service';

export const REFRESH_COOKIE = 'blubbio_refresh';

function cookieOptions(config: ConfigService): CookieOptions {
  // lax works: blubb.io and api.blubb.io are the same site, and locally the dev server proxies.
  return {
    httpOnly: true,
    secure: config.get<string>('COOKIE_SECURE') !== 'false',
    sameSite: 'lax',
    path: `/${API_PREFIX}/auth`,
  };
}

export function readRefreshCookie(request: Request): string | null {
  const cookies: unknown = request.cookies;
  if (!isRecord(cookies)) return null;
  const value = cookies[REFRESH_COOKIE];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function setRefreshCookie(response: Response, token: string, config: ConfigService): void {
  response.cookie(REFRESH_COOKIE, token, {
    ...cookieOptions(config),
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

export function clearRefreshCookie(response: Response, config: ConfigService): void {
  response.clearCookie(REFRESH_COOKIE, cookieOptions(config));
}
