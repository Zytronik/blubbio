import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ROLES,
  isCountryCode,
  isOneOf,
  isRecord,
  isRegistered,
  type SessionUser,
} from '@blubbio/shared';
import { type EntityManager, LessThan, MoreThan, Repository } from 'typeorm';
import { createStoredToken, isLiveToken, parseSecretToken } from '../common/secret-token';
import { UserEntity } from '../users/user.entity';
import { RefreshTokenEntity } from './refresh-token.entity';

const USER_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const GUEST_ACCESS_TOKEN_TTL_SECONDS = 12 * 60 * 60;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokens: Repository<RefreshTokenEntity>,
  ) {}

  signAccessToken(user: SessionUser): string {
    return this.jwt.sign(
      { sub: user.id, username: user.username, role: user.role, country: user.country },
      {
        expiresIn: isRegistered(user)
          ? USER_ACCESS_TOKEN_TTL_SECONDS
          : GUEST_ACCESS_TOKEN_TTL_SECONDS,
      },
    );
  }

  verifyAccessToken(token: string): SessionUser | null {
    try {
      const payload: unknown = this.jwt.verify(token);
      if (!isRecord(payload)) return null;
      const { sub, username, role, country } = payload;
      if (typeof sub !== 'string' || typeof username !== 'string' || !isOneOf(ROLES, role))
        return null;
      return { id: sub, username, role, country: isCountryCode(country) ? country : null };
    } catch {
      return null;
    }
  }

  async createRefreshToken(
    userId: string,
    manager: EntityManager = this.refreshTokens.manager,
  ): Promise<string> {
    const { token, row } = createStoredToken(userId, REFRESH_TOKEN_TTL_MS);
    await manager.insert(RefreshTokenEntity, row);
    return token;
  }

  async rotateRefreshToken(token: string): Promise<{ userId: string; token: string } | null> {
    const stored = await this.findValid(token);
    if (!stored) return null;
    const { userId } = stored;
    return this.refreshTokens.manager.transaction(async (manager) => {
      await manager.findOne(UserEntity, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });
      const now = new Date();
      const { affected } = await manager.delete(RefreshTokenEntity, stored.id);
      const live = await manager.exists(RefreshTokenEntity, {
        where: { userId, expiresAt: MoreThan(now) },
      });
      if (!affected && !live) return null;
      await manager.delete(RefreshTokenEntity, { userId, expiresAt: LessThan(now) });
      return { userId, token: await this.createRefreshToken(userId, manager) };
    });
  }

  async revokeRefreshToken(token: string): Promise<void> {
    const parsed = parseSecretToken(token);
    if (parsed) await this.refreshTokens.delete(parsed.id);
  }

  async revokeAllRefreshTokens(
    userId: string,
    manager: EntityManager = this.refreshTokens.manager,
  ): Promise<void> {
    await manager.delete(RefreshTokenEntity, { userId });
  }

  private async findValid(token: string): Promise<RefreshTokenEntity | null> {
    const parsed = parseSecretToken(token);
    const stored = parsed && (await this.refreshTokens.findOneBy({ id: parsed.id }));
    return parsed && stored && isLiveToken(stored, parsed.secret) ? stored : null;
  }
}
