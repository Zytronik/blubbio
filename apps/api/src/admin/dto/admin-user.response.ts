import { ApiProperty } from '@nestjs/swagger';
import {
  ACCOUNT_ROLES,
  type AccountRole,
  type AdminUser,
  type AdminUserPage,
  type PasswordResetLink,
} from '@blubbio/shared';

export class AdminUserResponse implements AdminUser {
  id: string;
  username: string;

  @ApiProperty({ type: String, nullable: true })
  email: string | null;

  @ApiProperty({ enum: ACCOUNT_ROLES })
  role: AccountRole;

  @ApiProperty({ type: String, nullable: true, example: 'CH' })
  country: string | null;

  createdAt: string;

  @ApiProperty({ type: String, nullable: true })
  bannedAt: string | null;
}

export class AdminUserPageResponse implements AdminUserPage {
  users: AdminUserResponse[];
  total: number;
}

export class PasswordResetLinkResponse implements PasswordResetLink {
  // For `/reset-password?token=…`
  token: string;
  expiresAt: string;
}
