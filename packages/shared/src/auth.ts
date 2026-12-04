const USERNAME_MIN_LENGTH = 2;
export const USERNAME_MAX_LENGTH = 15;
const USERNAME_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const GUEST_PREFIX = 'Guest-';
const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 72;
export const EMAIL_MAX_LENGTH = 254;

export const SUPPORT_EMAIL = 'support@blubb.io';

export const ACCOUNT_FIELD_ERRORS = {
  username: `Usernames are ${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters: letters, digits, "_" and "-".`,
  usernameReserved: `Usernames can't start with "${GUEST_PREFIX}".`,
  guestName: `Guest names are up to ${USERNAME_MAX_LENGTH} characters: letters, digits, "_" and "-".`,
  password: `Passwords are ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters long.`,
  passwordRepeat: "The passwords don't match.",
  email: 'That is not a valid email address.',
} as const;

// The roles a stored account can have; guests have none.
export const ACCOUNT_ROLES = ['user', 'admin'] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];
export const ROLES = ['guest', ...ACCOUNT_ROLES] as const;
export type Role = (typeof ROLES)[number];

export interface SessionUser {
  id: string;
  username: string;
  role: Role;
  // ISO 3166-1 alpha-2 (`CH`), from the IP at registration or when the guest started; for the
  // national leaderboard. `null` when it couldn't be told.
  country: string | null;
}

// Users and admins: everyone with an account.
export function isRegistered({ role }: Pick<SessionUser, 'role'>): boolean {
  return role !== 'guest';
}

export function isAdmin({ role }: Pick<SessionUser, 'role'>): boolean {
  return role === 'admin';
}

export interface AuthSession {
  accessToken: string;
  user: SessionUser;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email: string | null;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface GuestRequest {
  name: string | null;
}

export interface UsernameAvailabilityQuery {
  username: string;
}

export interface UsernameAvailability {
  username: string;
  available: boolean;
}

export interface PasswordResetCheckRequest {
  token: string;
}

export interface PasswordResetCheck {
  username: string;
}

export interface PasswordResetRequest {
  token: string;
  password: string;
}

export interface Account {
  id: string;
  username: string;
  email: string | null;
  createdAt: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
}

export function normalizeUsername(value: string): string {
  return value.trim();
}

export function usernameKey(value: string): string {
  return normalizeUsername(value).toLowerCase();
}

function isUsernameShaped(value: string, minLength: number): boolean {
  return (
    value.length >= minLength && value.length <= USERNAME_MAX_LENGTH && USERNAME_PATTERN.test(value)
  );
}

export function isCountryCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value);
}

export function isGuestName(value: string): boolean {
  return usernameKey(value).startsWith(GUEST_PREFIX.toLowerCase());
}

export function usernameError(value: string): string | null {
  const username = normalizeUsername(value);
  if (!isUsernameShaped(username, USERNAME_MIN_LENGTH)) return ACCOUNT_FIELD_ERRORS.username;
  if (isGuestName(username)) return ACCOUNT_FIELD_ERRORS.usernameReserved;
  return null;
}

export function isValidGuestName(value: string): boolean {
  const name = value.trim();
  return name.length === 0 || isUsernameShaped(name, 1);
}

export function isValidPassword(value: string): boolean {
  return value.length >= PASSWORD_MIN_LENGTH && value.length <= PASSWORD_MAX_LENGTH;
}

export function normalizeEmail(value: string | null | undefined): string | null {
  const email = (value ?? '').trim().toLowerCase();
  return email.length > 0 ? email : null;
}

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= EMAIL_MAX_LENGTH && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
