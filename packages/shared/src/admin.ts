import type { AccountRole } from './auth';
import type { SoloMode } from './games';
import type { Room, RoomPlayer } from './rooms';

export type RunningGamePlayer = Pick<RoomPlayer, 'id' | 'username' | 'isGuest'>;

export interface RunningGame {
  player: RunningGamePlayer;
  mode: SoloMode;
  // ISO time
  startedAt: string;
}

export interface AdminRoom extends Room {
  // ISO times; `gameStartedAt` only while a game is on.
  createdAt: string;
  gameStartedAt: string | null;
  // Players kicked from it, who can't come back.
  kicked: number;
}

export const ADMIN_USERS_PAGE_SIZE = 50;

export interface AdminUser {
  id: string;
  username: string;
  email: string | null;
  role: AccountRole;
  country: string | null;
  // ISO times
  createdAt: string;
  bannedAt: string | null;
}

export interface AdminUsersQuery {
  // Part of the username or email; empty for everyone
  search: string;
  // From 1, newest accounts first
  page: number;
}

export interface AdminUserPage {
  users: AdminUser[];
  total: number;
}

export interface RoleChange {
  role: AccountRole;
}

export interface PasswordResetLink {
  token: string;
  expiresAt: string;
}

export function passwordResetPath(token: string): string {
  return `/reset-password?token=${encodeURIComponent(token)}`;
}
