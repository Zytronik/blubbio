import { API_PREFIX } from '@blubbio/shared';
import type { TestApi } from './test-api';

export interface Reply<T> {
  status: number;
  body: T;
  // The refresh cookie the response set, as a Cookie header sends it; '' when it cleared it
  refreshCookie: string | null;
}

export interface CallOptions {
  token?: string;
  cookie?: string;
  body?: unknown;
  form?: FormData;
  headers?: Record<string, string>;
}

const REFRESH_COOKIE = 'blubbio_refresh';

function refreshCookieOf(response: Response): string | null {
  const set = response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith(`${REFRESH_COOKIE}=`));
  if (set === undefined) return null;
  const pair = set.split(';')[0] ?? '';
  return pair === `${REFRESH_COOKIE}=` ? '' : pair;
}

// `T` is what the test expects the route to answer: the test's assertions check it.
export async function call<T = unknown>(
  api: TestApi,
  method: string,
  path: string,
  { token, cookie, body, form, headers = {} }: CallOptions = {},
): Promise<Reply<T>> {
  const sent: Record<string, string> = { ...headers };
  if (token !== undefined) sent['authorization'] = `Bearer ${token}`;
  if (cookie !== undefined) sent['cookie'] = cookie;
  if (body !== undefined) sent['content-type'] = 'application/json';
  const response = await fetch(`${api.url}/${API_PREFIX}${path}`, {
    method,
    headers: sent,
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    redirect: 'manual',
  });
  const text = await response.text();
  const json: unknown =
    text !== '' && response.headers.get('content-type')?.includes('json') ? JSON.parse(text) : text;
  return { status: response.status, body: json as T, refreshCookie: refreshCookieOf(response) };
}
