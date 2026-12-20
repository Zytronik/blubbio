import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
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
import { isLiveToken, parseSecretToken } from '../common/secret-token';
import { SoloBestEntity } from '../games/solo-best.entity';
import { Players } from '../users/players';
import { UserEntity } from '../users/user.entity';
import { PasswordResetTokenEntity } from './password-reset-token.entity';
import { TokenService } from './token.service';

const BANNED = 'This account is banned.';

const BCRYPT_ROUNDS = 10;
const DUMMY_PASSWORD_HASH = hashSync('not-a-real-password', BCRYPT_ROUNDS);
const INVALID_RESET_LINK = 'This reset link is invalid or has expired. Ask support for a new one.';
const SIGN_IN_AGAIN = 'Your account changed while you were signing in. Try again.';

function randomGuestName(): string {
  return randomBytes(6).toString('base64url').replace(/[-_]/g, 'x').slice(0, 6);
}

export interface IssuedSession {
  session: AuthSession;
  refreshToken: string | null;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly players: Players,
    @InjectRepository(PasswordResetTokenEntity)
    private readonly resetTokens: Repository<PasswordResetTokenEntity>,
    private readonly tokens: TokenService,
  ) {}

  async register(
    { username, password, email }: RegisterRequest,
    country: string | null,
  ): Promise<IssuedSession> {
    const user = this.users.create({
      id: randomUUID(),
      username: normalizeUsername(username),
      usernameKey: usernameKey(username),
      email: normalizeEmail(email),
      passwordHash: await hash(password, BCRYPT_ROUNDS),
      country,
    });
    const saved = await uniqueOrConflict(
      uniqueOrConflict(this.users.save(user), 'UQ_users_username_key', 'That username is taken.'),
      'UQ_users_email',
      'An account with that email exists already.',
    );
    return this.userSession(saved);
  }

  async login(
    { username, password }: LoginRequest,
    lookUpCountry: () => Promise<string | null>,
  ): Promise<IssuedSession> {
    const user = await this.players.named(username);
    const valid = await compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !valid) throw new UnauthorizedException('Wrong username or password.');
    return this.signIn(user, lookUpCountry);
  }

  async signIn(
    user: UserEntity,
    lookUpCountry: () => Promise<string | null>,
  ): Promise<IssuedSession> {
    if (user.bannedAt !== null) throw new ForbiddenException(BANNED);
    if (user.country === null) {
      user.country = await lookUpCountry();
      if (user.country !== null) await this.setCountry(user.id, user.country);
    }
    return this.userSession(user);
  }

  guest({ name }: GuestRequest, country: string | null): IssuedSession {
    const chosen = (name ?? '').trim();
    const user: SessionUser = {
      id: `guest:${randomUUID()}`,
      username: `${GUEST_PREFIX}${chosen.length > 0 ? chosen : randomGuestName()}`,
      role: 'guest',
      country,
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
    if (user.bannedAt !== null) throw new UnauthorizedException(BANNED);
    return { session: this.session(user), refreshToken: rotated.token };
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revokeRefreshToken(refreshToken);
  }

  async checkPasswordReset(token: string): Promise<PasswordResetCheck> {
    const stored = await this.findResetToken(token);
    return { username: stored.user.username };
  }

  async resetPassword({ token, password }: PasswordResetRequest): Promise<void> {
    const { id, userId } = await this.findResetToken(token);
    const passwordHash = await hash(password, BCRYPT_ROUNDS);
    await this.users.manager.transaction(async (manager) => {
      const claimed = await manager.delete(PasswordResetTokenEntity, { id });
      if (!claimed.affected) throw new BadRequestException(INVALID_RESET_LINK);
      await manager.delete(PasswordResetTokenEntity, { userId });
      await manager.update(UserEntity, userId, { passwordHash });
      await this.tokens.revokeAllRefreshTokens(userId, manager);
    });
  }

  private async findResetToken(token: string): Promise<PasswordResetTokenEntity> {
    const parsed = parseSecretToken(token);
    const stored =
      parsed &&
      (await this.resetTokens.findOne({ where: { id: parsed.id }, relations: { user: true } }));
    if (!parsed || !stored || !isLiveToken(stored, parsed.secret)) {
      throw new BadRequestException(INVALID_RESET_LINK);
    }
    return stored;
  }

  private async setCountry(userId: string, country: string): Promise<void> {
    await this.users.manager.transaction(async (manager) => {
      await manager.update(UserEntity, userId, { country });
      await manager.update(SoloBestEntity, { userId }, { country });
    });
  }

  private async userSession(user: UserEntity): Promise<IssuedSession> {
    const refreshToken = await this.users.manager.transaction(async (manager) => {
      const current = await manager.findOne(UserEntity, {
        where: { id: user.id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!current || current.passwordHash !== user.passwordHash || current.bannedAt !== null) {
        throw new UnauthorizedException(SIGN_IN_AGAIN);
      }
      return this.tokens.createRefreshToken(user.id, manager);
    });
    return { session: this.session(user), refreshToken };
  }

  private session(user: UserEntity): AuthSession {
    const sessionUser: SessionUser = {
      id: user.id,
      username: user.username,
      role: user.role,
      country: user.country,
    };
    return { accessToken: this.tokens.signAccessToken(sessionUser), user: sessionUser };
  }
}
