import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { isCountryCode, isOneOf, isRecord, type Role, type SessionUser } from '@blubbio/shared';
import { LessThan, Repository } from 'typeorm';
import { createStoredToken, isLiveToken, parseSecretToken } from '../common/secret-token';
import { RefreshTokenEntity } from './refresh-token.entity';

const USER_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const GUEST_ACCESS_TOKEN_TTL_SECONDS = 12 * 60 * 60;
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const ROLES: readonly Role[] = ['user', 'guest'];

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
        expiresIn:
          user.role === 'guest' ? GUEST_ACCESS_TOKEN_TTL_SECONDS : USER_ACCESS_TOKEN_TTL_SECONDS,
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
      // Tokens from before countries existed have none.
      return { id: sub, username, role, country: isCountryCode(country) ? country : null };
    } catch {
      return null;
    }
  }

  async createRefreshToken(userId: string): Promise<string> {
    const { token, row } = createStoredToken(userId, REFRESH_TOKEN_TTL_MS);
    await this.refreshTokens.insert(row);
    return token;
  }

  async rotateRefreshToken(token: string): Promise<{ userId: string; token: string } | null> {
    const stored = await this.findValid(token);
    if (!stored) return null;
    await this.refreshTokens.delete(stored.id);
    await this.refreshTokens.delete({ userId: stored.userId, expiresAt: LessThan(new Date()) });
    return { userId: stored.userId, token: await this.createRefreshToken(stored.userId) };
  }

  async revokeRefreshToken(token: string): Promise<void> {
    const parsed = parseSecretToken(token);
    if (parsed) await this.refreshTokens.delete(parsed.id);
  }

  async revokeAllRefreshTokens(userId: string): Promise<void> {
    await this.refreshTokens.delete({ userId });
  }

  private async findValid(token: string): Promise<RefreshTokenEntity | null> {
    const parsed = parseSecretToken(token);
    const stored = parsed && (await this.refreshTokens.findOneBy({ id: parsed.id }));
    return parsed && stored && isLiveToken(stored, parsed.secret) ? stored : null;
  }
}
