import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GUEST_PREFIX,
  normalizeEmail,
  normalizeUsername,
  usernameKey,
  type AuthSession,
  type GuestRequest,
  type LoginRequest,
  type PasswordResetCheck,
  type PasswordResetRequest,
  type RegisterRequest,
  type SessionUser,
} from '@blubbio/shared';
import { compare, hash, hashSync } from 'bcryptjs';
import { randomBytes, randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { uniqueOrConflict } from '../common/database-errors';
import { parseSecretToken, secretMatches } from '../common/secret-token';
import { UserEntity } from '../users/user.entity';
import { PasswordResetTokenEntity } from './password-reset-token.entity';
import { TokenService } from './token.service';

const BCRYPT_ROUNDS = 10;
/** Compared against when the username doesn't exist, so both cases take as long. */
const DUMMY_PASSWORD_HASH = hashSync('not-a-real-password', BCRYPT_ROUNDS);
const INVALID_RESET_LINK = 'This reset link is invalid or has expired. Ask support for a new one.';

export function hashPassword(password: string): Promise<string> {
  return hash(password, BCRYPT_ROUNDS);
}

export function passwordMatches(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

/** Six letters and digits for a guest who didn't pick a name */
function randomGuestName(): string {
  return randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 6);
}

interface IssuedSession {
  session: AuthSession;
  /** Users only: set as the refresh cookie */
  refreshToken: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(PasswordResetTokenEntity)
    private readonly resetTokens: Repository<PasswordResetTokenEntity>,
    private readonly tokens: TokenService,
  ) {}

  async register({ username, password, email }: RegisterRequest): Promise<IssuedSession> {
    const user = this.users.create({
      id: randomUUID(),
      username: normalizeUsername(username),
      usernameKey: usernameKey(username),
      email: normalizeEmail(email),
      passwordHash: await hashPassword(password),
    });
    const saved = await uniqueOrConflict(
      uniqueOrConflict(this.users.save(user), 'UQ_users_username_key', 'That username is taken.'),
      'UQ_users_email',
      'An account with that email exists already.',
    );
    return this.userSession(saved);
  }

  async login({ username, password }: LoginRequest): Promise<IssuedSession> {
    const user = await this.users.findOneBy({ usernameKey: usernameKey(username) });
    const valid = await passwordMatches(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !valid) throw new UnauthorizedException('Wrong username or password.');
    return this.userSession(user);
  }

  /** Nothing is stored: the guest exists as long as their access token. */
  guest({ name }: GuestRequest): IssuedSession {
    const chosen = (name ?? '').trim();
    const user: SessionUser = {
      id: `guest:${randomUUID()}`,
      username: `${GUEST_PREFIX}${chosen.length > 0 ? chosen : randomGuestName()}`,
      role: 'guest',
    };
    return {
      session: { accessToken: this.tokens.signAccessToken(user), user },
      refreshToken: null,
    };
  }

  async refresh(refreshToken: string): Promise<IssuedSession> {
    const rotated = await this.tokens.rotateRefreshToken(refreshToken);
    const user = rotated && (await this.users.findOneBy({ id: rotated.userId }));
    if (!rotated || !user) throw new UnauthorizedException('Your session has expired.');
    return { session: this.session(user), refreshToken: rotated.token };
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revokeRefreshToken(refreshToken);
  }

  async checkPasswordReset(token: string): Promise<PasswordResetCheck> {
    const stored = await this.findResetToken(token);
    return { username: stored.user.username };
  }

  /** Uses up the link, and logs out every device. */
  async resetPassword({ token, password }: PasswordResetRequest): Promise<void> {
    const stored = await this.findResetToken(token);
    await this.users.update(stored.userId, { passwordHash: await hashPassword(password) });
    await this.resetTokens.delete({ userId: stored.userId });
    await this.tokens.revokeAllRefreshTokens(stored.userId);
  }

  private async findResetToken(token: string): Promise<PasswordResetTokenEntity> {
    const parsed = parseSecretToken(token);
    const stored =
      parsed &&
      (await this.resetTokens.findOne({ where: { id: parsed.id }, relations: { user: true } }));
    if (
      !parsed ||
      !stored ||
      stored.expiresAt.getTime() <= Date.now() ||
      !secretMatches(parsed.secret, stored.tokenHash)
    )
      throw new BadRequestException(INVALID_RESET_LINK);
    return stored;
  }

  private async userSession(user: UserEntity): Promise<IssuedSession> {
    return { session: this.session(user), refreshToken: await this.tokens.createRefreshToken(user.id) };
  }

  private session(user: UserEntity): AuthSession {
    const sessionUser: SessionUser = { id: user.id, username: user.username, role: 'user' };
    return { accessToken: this.tokens.signAccessToken(sessionUser), user: sessionUser };
  }
}
