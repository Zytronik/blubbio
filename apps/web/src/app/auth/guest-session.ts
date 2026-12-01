import { isRecord, type AuthSession } from '@blubbio/shared';

/**
 * A guest's session lives in `sessionStorage`: it survives a reload but not the tab, like the
 * guest itself. Users never land here; their refresh token is an httpOnly cookie.
 */
const KEY = 'blubbio.guest';

function isAuthSession(value: unknown): value is AuthSession {
  if (!isRecord(value) || typeof value['accessToken'] !== 'string') return false;
  const user = value['user'];
  return (
    isRecord(user) &&
    typeof user['id'] === 'string' &&
    typeof user['username'] === 'string' &&
    user['role'] === 'guest'
  );
}

export function loadGuestSession(): AuthSession | null {
  try {
    const stored = sessionStorage.getItem(KEY);
    if (stored === null) return null;
    const parsed: unknown = JSON.parse(stored);
    return isAuthSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveGuestSession(session: AuthSession): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Private mode or storage off: the guest just doesn't survive a reload.
  }
}

export function clearGuestSession(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing stored then either.
  }
}
