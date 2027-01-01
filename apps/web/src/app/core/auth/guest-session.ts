import { isCountryCode, isRecord, type AuthSession } from '@blubbio/shared';
import { readJson, removeStored, writeJson } from '../storage/storage';

const KEY = 'blubbio.guest';

function isAuthSession(value: unknown): value is AuthSession {
  if (!isRecord(value) || typeof value['accessToken'] !== 'string') return false;
  const user = value['user'];
  return (
    isRecord(user) &&
    typeof user['id'] === 'string' &&
    typeof user['username'] === 'string' &&
    user['role'] === 'guest' &&
    (user['country'] === null || isCountryCode(user['country']))
  );
}

function hasExpired({ accessToken }: AuthSession): boolean {
  const [, encoded = ''] = accessToken.split('.');
  try {
    const payload: unknown = JSON.parse(atob(encoded.replaceAll('-', '+').replaceAll('_', '/')));
    return (
      isRecord(payload) && typeof payload['exp'] === 'number' && payload['exp'] * 1000 <= Date.now()
    );
  } catch {
    return false;
  }
}

export function loadGuestSession(): AuthSession | null {
  const stored = readJson(KEY, 'session');
  return isAuthSession(stored) && !hasExpired(stored) ? stored : null;
}

export function saveGuestSession(session: AuthSession): void {
  writeJson(KEY, session, 'session');
}

export function clearGuestSession(): void {
  removeStored(KEY, 'session');
}
