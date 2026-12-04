import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ADMIN_USERS_PAGE_SIZE,
  type AccountRole,
  type AdminUser,
  type AdminUserPage,
  type AdminUsersQuery,
  type PasswordResetLink,
} from '@blubbio/shared';
import { ILike, Repository } from 'typeorm';
import { PasswordResetTokenEntity } from '../auth/password-reset-token.entity';
import { issuePasswordResetToken, PASSWORD_RESET_TTL_MS } from '../auth/password-reset-tokens';
import { TokenService } from '../auth/token.service';
import { BlobStorage } from '../common/blob-storage';
import { ReplaysService } from '../games/replays.service';
import { UserEntity } from '../users/user.entity';

function toAdminUser(user: UserEntity): AdminUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    country: user.country,
    createdAt: user.createdAt.toISOString(),
    bannedAt: user.bannedAt?.toISOString() ?? null,
  };
}

// For ILIKE: `%` and `_` in a search are meant literally.
function containing(search: string): string {
  return `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

// Role changes and bans reach a player's running session with its next token refresh, at most
// 15 minutes later; a ban ends their refresh tokens right away.
@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(PasswordResetTokenEntity)
    private readonly resetTokens: Repository<PasswordResetTokenEntity>,
    private readonly tokens: TokenService,
    private readonly blobs: BlobStorage,
    private readonly replays: ReplaysService,
  ) {}

  async list({ search, page }: AdminUsersQuery): Promise<AdminUserPage> {
    const term = search.trim();
    const where =
      term === ''
        ? {}
        : [{ username: ILike(containing(term)) }, { email: ILike(containing(term)) }];
    const [users, total] = await this.users.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * ADMIN_USERS_PAGE_SIZE,
      take: ADMIN_USERS_PAGE_SIZE,
    });
    return { users: users.map(toAdminUser), total };
  }

  async setRole(adminId: string, id: string, role: AccountRole): Promise<AdminUser> {
    if (id === adminId && role !== 'admin') {
      throw new BadRequestException("You can't take your own admin role.");
    }
    return this.change(id, { role });
  }

  async ban(adminId: string, id: string): Promise<AdminUser> {
    if (id === adminId) throw new BadRequestException("You can't ban yourself.");
    const user = await this.change(id, { bannedAt: new Date() });
    await this.tokens.revokeAllRefreshTokens(id);
    return user;
  }

  unban(id: string): Promise<AdminUser> {
    return this.change(id, { bannedAt: null });
  }

  async remove(adminId: string, id: string): Promise<void> {
    if (id === adminId) throw new BadRequestException("You can't delete your own account here.");
    const user = await this.find(id);
    await this.replays.forgetPlayer(id);
    // Their games, bests and tokens go with them (ON DELETE CASCADE).
    await this.users.delete(id);
    await this.replays.removeUnused();
    for (const url of [user.avatarUrl, user.bannerUrl]) {
      if (url !== null) await this.blobs.remove(url);
    }
  }

  async resetLink(id: string): Promise<PasswordResetLink> {
    await this.find(id);
    return {
      token: await issuePasswordResetToken(this.resetTokens, id),
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS).toISOString(),
    };
  }

  private async change(
    id: string,
    changes: Partial<Pick<UserEntity, 'role' | 'bannedAt'>>,
  ): Promise<AdminUser> {
    const user = await this.find(id);
    Object.assign(user, changes);
    await this.users.update(id, changes);
    return toAdminUser(user);
  }

  private async find(id: string): Promise<UserEntity> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('This player has no account (anymore).');
    return user;
  }
}
