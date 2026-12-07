import type { AccountRole } from './auth';
import type { SoloMode, Variant } from './games';
import type { PlayerIdentity, Room } from './rooms';
import type { IsoTime } from './units';

export interface RunningGame {
  player: PlayerIdentity;
  mode: SoloMode;
  variant: Variant;
  startedAt: IsoTime;
}

export interface AdminRoom extends Room {
  createdAt: IsoTime;
  gameStartedAt: IsoTime | null;
  kicked: number;
}

export const ADMIN_USERS_PAGE_SIZE = 50;

export interface AdminUser {
  id: string;
  username: string;
  email: string | null;
  role: AccountRole;
  country: string | null;
  createdAt: IsoTime;
  bannedAt: IsoTime | null;
}

export interface AdminUsersQuery {
  search: string;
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
