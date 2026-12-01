import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { isOneOf, isRecord, type Role, type SessionUser } from '@blubbio/shared';
import { LessThan, Repository } from 'typeorm';
import { createSecretToken, parseSecretToken, secretMatches } from '../common/secret-token';
import { RefreshTokenEntity } from './refresh-token.entity';

export const USER_ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
/** Guests can't refresh, so theirs lasts a whole play session. */
export const GUEST_ACCESS_TOKEN_TTL_SECONDS = 12 * 60 * 60;
/** Users stay logged in for 30 days per device. */
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const ROLES: readonly Role[] = ['user', 'guest'];

/**
 * Access tokens are JWTs (stateless, checked on every request and socket). Refresh tokens are
 * random and stored hashed, so they can be revoked per device and are rotated on every use.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokens: Repository<RefreshTokenEntity>,
  ) {}

  signAccessToken(user: SessionUser): string {
    return this.jwt.sign(
      { sub: user.id, username: user.username, role: user.role },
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
      const { sub, username, role } = payload;
      if (typeof sub !== 'string' || typeof username !== 'string' || !isOneOf(ROLES, role))
        return null;
      return { id: sub, username, role };
    } catch {
      return null;
    }
  }

  async createRefreshToken(userId: string): Promise<string> {
    const created = createSecretToken();
    await this.refreshTokens.insert({
      id: created.id,
      userId,
      tokenHash: created.secretHash,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    });
    return created.token;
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
    if (!parsed) return null;
    const stored = await this.refreshTokens.findOneBy({ id: parsed.id });
    if (!stored || stored.expiresAt.getTime() <= Date.now()) return null;
    return secretMatches(parsed.secret, stored.tokenHash) ? stored : null;
  }
}
