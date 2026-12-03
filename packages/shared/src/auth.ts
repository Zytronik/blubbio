const USERNAME_MIN_LENGTH = 2;
export const USERNAME_MAX_LENGTH = 15;
/** Letters, digits, `_` and `-`: no spaces. */
const USERNAME_PATTERN = /^[a-zA-Z0-9_-]+$/;
/** Guests are called `Guest-<name>`, so no account can look like one. */
export const GUEST_PREFIX = 'Guest-';
const PASSWORD_MIN_LENGTH = 8;
/** bcrypt ignores everything after 72 bytes. */
export const PASSWORD_MAX_LENGTH = 72;
export const EMAIL_MAX_LENGTH = 254;

/**
 * There's no mail server: a forgotten password is reset by writing to this address from the
 * account's email, and support sends back a reset link (`npm run user:reset-link -w api`).
 */
export const SUPPORT_EMAIL = 'support@blubb.io';

export const ACCOUNT_FIELD_ERRORS = {
  username: `Usernames are ${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters: letters, digits, "_" and "-".`,
  usernameReserved: `Usernames can't start with "${GUEST_PREFIX}".`,
  guestName: `Guest names are up to ${USERNAME_MAX_LENGTH} characters: letters, digits, "_" and "-".`,
  password: `Passwords are ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters long.`,
  passwordRepeat: "The passwords don't match.",
  email: 'That is not a valid email address.',
} as const;

/** A registered player, or a guest who only exists while their session lasts */
export type Role = 'user' | 'guest';

/** Who is playing, as every request and socket sees them */
export interface SessionUser {
  /** A user's id, or `guest:<uuid>` for a guest */
  id: string;
  username: string;
  role: Role;
}

/**
 * Response of register, login, guest and refresh. A user's refresh token is never in the body:
 * it's an httpOnly cookie scoped to `/api/auth`. Guests have none and start over when their
 * access token runs out.
 */
export interface AuthSession {
  accessToken: string;
  user: SessionUser;
}

/** Body of `POST /api/auth/register` */
export interface RegisterRequest {
  username: string;
  password: string;
  /** Optional and unverified: only for support and password resets */
  email: string | null;
}

/** Body of `POST /api/auth/login` */
export interface LoginRequest {
  username: string;
  password: string;
}

/** Body of `POST /api/auth/guest` */
export interface GuestRequest {
  /** Becomes `Guest-<name>`; random when empty */
  name: string | null;
}

/** Query of `GET /api/users/username-available` */
export interface UsernameAvailabilityQuery {
  username: string;
}

/** Response of `GET /api/users/username-available` */
export interface UsernameAvailability {
  username: string;
  available: boolean;
}

/** Body of `POST /api/auth/password-reset/check` */
export interface PasswordResetCheckRequest {
  token: string;
}

/** Response of `POST /api/auth/password-reset/check` */
export interface PasswordResetCheck {
  /** Whose password the link resets */
  username: string;
}

/** Body of `POST /api/auth/password-reset`. Logs out every device. */
export interface PasswordResetRequest {
  token: string;
  password: string;
}

/** Response of `GET /api/users/me` and of changing a profile image */
export interface Account {
  id: string;
  username: string;
  email: string | null;
  /** ISO 8601 */
  createdAt: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
}

export function normalizeUsername(value: string): string {
  return value.trim();
}

/** Lowercased: usernames are unique and log in regardless of case. */
export function usernameKey(value: string): string {
  return normalizeUsername(value).toLowerCase();
}

function isUsernameShaped(value: string, minLength: number): boolean {
  return (
    value.length >= minLength && value.length <= USERNAME_MAX_LENGTH && USERNAME_PATTERN.test(value)
  );
}

/** Guests' names: no account and no profile behind them */
export function isGuestName(value: string): boolean {
  return usernameKey(value).startsWith(GUEST_PREFIX.toLowerCase());
}

/** The message for an invalid username, or `null` when it's fine */
export function usernameError(value: string): string | null {
  const username = normalizeUsername(value);
  if (!isUsernameShaped(username, USERNAME_MIN_LENGTH)) return ACCOUNT_FIELD_ERRORS.username;
  if (isGuestName(username)) return ACCOUNT_FIELD_ERRORS.usernameReserved;
  return null;
}

/** Empty is fine: the API picks a random name. */
export function isValidGuestName(value: string): boolean {
  const name = value.trim();
  return name.length === 0 || isUsernameShaped(name, 1);
}

export function isValidPassword(value: string): boolean {
  return value.length >= PASSWORD_MIN_LENGTH && value.length <= PASSWORD_MAX_LENGTH;
}

/** Trimmed and lowercased; `null` when empty. */
export function normalizeEmail(value: string | null | undefined): string | null {
  const email = (value ?? '').trim().toLowerCase();
  return email.length > 0 ? email : null;
}

/** Something@something.tld, nothing stricter: the address is never mailed automatically. */
export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= EMAIL_MAX_LENGTH && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
