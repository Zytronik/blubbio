import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import {
  isRecord,
  type Passkey,
  type PasskeyAddOptions,
  type PasskeyAddRequest,
  type PasskeySignInOptions,
  type PasskeySignInRequest,
  type SessionUser,
} from '@blubbio/shared';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { uniqueOrConflict } from '../common/database-errors';
import { webUrl } from '../common/web-addresses';
import { AuthService, type IssuedSession } from './auth.service';
import { PasskeyEntity } from './passkey.entity';

type Ceremony = 'add' | 'sign-in';

const CHALLENGE_TTL_SECONDS = 120;
const RELYING_PARTY_NAME = 'blubb.io';
const UNKNOWN_PASSKEY = "This passkey doesn't belong to an account here.";
const EXPIRED = 'This passkey request has expired. Try again.';
function toPasskey({ id, name, createdAt, lastUsedAt }: PasskeyEntity): Passkey {
  return {
    id,
    name,
    createdAt: createdAt.toISOString(),
    lastUsedAt: lastUsedAt?.toISOString() ?? null,
  };
}

@Injectable()
export class PasskeysService {
  constructor(
    @InjectRepository(PasskeyEntity)
    private readonly passkeys: Repository<PasskeyEntity>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly auth: AuthService,
  ) {}

  async addOptions(user: SessionUser): Promise<PasskeyAddOptions> {
    const existing = await this.passkeys.findBy({ userId: user.id });
    const options = await generateRegistrationOptions({
      rpName: RELYING_PARTY_NAME,
      rpID: this.relyingPartyId(),
      userName: user.username,
      userID: new TextEncoder().encode(user.id),
      attestationType: 'none',
      excludeCredentials: existing.map((passkey) => ({
        id: passkey.credentialId,
        transports: passkey.transports,
      })),
      authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
    });
    return { token: this.challengeToken('add', options.challenge, user.id), options };
  }

  async add(user: SessionUser, { token, name, response }: PasskeyAddRequest): Promise<Passkey> {
    const challenge = this.challengeOf(token, 'add', user.id);
    const { verified, registrationInfo } = await verifyRegistrationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: webUrl(),
      expectedRPID: this.relyingPartyId(),
      requireUserVerification: false,
    }).catch(() => ({ verified: false, registrationInfo: undefined }));
    if (!verified || !registrationInfo) {
      throw new BadRequestException("This passkey couldn't be checked. Try again.");
    }
    const { credential } = registrationInfo;
    const passkey = this.passkeys.create({
      id: randomUUID(),
      userId: user.id,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports ?? [],
      name: name.trim(),
      lastUsedAt: null,
    });
    return toPasskey(
      await uniqueOrConflict(
        this.passkeys.save(passkey),
        'UQ_passkeys_credential_id',
        'This passkey is added already.',
      ),
    );
  }

  async list(userId: string): Promise<Passkey[]> {
    const passkeys = await this.passkeys.find({ where: { userId }, order: { createdAt: 'ASC' } });
    return passkeys.map(toPasskey);
  }

  async rename(userId: string, id: string, name: string): Promise<Passkey> {
    const passkey = await this.owned(userId, id);
    passkey.name = name.trim();
    return toPasskey(await this.passkeys.save(passkey));
  }

  async remove(userId: string, id: string): Promise<void> {
    const removed = await this.passkeys.delete({ id, userId });
    if (!removed.affected) throw new NotFoundException('There is no such passkey.');
  }

  async signInOptions(): Promise<PasskeySignInOptions> {
    const options = await generateAuthenticationOptions({
      rpID: this.relyingPartyId(),
      userVerification: 'preferred',
    });
    return { token: this.challengeToken('sign-in', options.challenge), options };
  }

  async signIn(
    { token, response }: PasskeySignInRequest,
    lookUpCountry: () => Promise<string | null>,
  ): Promise<IssuedSession> {
    const challenge = this.challengeOf(token, 'sign-in', null);
    const passkey = await this.passkeys.findOne({
      where: { credentialId: response.id },
      relations: { user: true },
    });
    if (!passkey) throw new UnauthorizedException(UNKNOWN_PASSKEY);
    const { verified, authenticationInfo } = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: webUrl(),
      expectedRPID: this.relyingPartyId(),
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: passkey.counter,
        transports: passkey.transports,
      },
      requireUserVerification: false,
    }).catch(() => ({ verified: false, authenticationInfo: undefined }));
    if (!verified || !authenticationInfo) throw new UnauthorizedException(UNKNOWN_PASSKEY);
    const session = await this.auth.signIn(passkey.user, lookUpCountry);
    await this.passkeys.update(passkey.id, {
      counter: authenticationInfo.newCounter,
      lastUsedAt: new Date(),
    });
    return session;
  }

  private async owned(userId: string, id: string): Promise<PasskeyEntity> {
    const passkey = await this.passkeys.findOneBy({ id, userId });
    if (!passkey) throw new NotFoundException('There is no such passkey.');
    return passkey;
  }

  private relyingPartyId(): string {
    return new URL(webUrl()).hostname;
  }

  private challengeSecret(): string {
    return `${this.config.getOrThrow<string>('JWT_ACCESS_SECRET')}:passkeys`;
  }

  private challengeToken(
    ceremony: Ceremony,
    challenge: string,
    userId: string | null = null,
  ): string {
    return this.jwt.sign(
      { ceremony, challenge, userId },
      { secret: this.challengeSecret(), expiresIn: CHALLENGE_TTL_SECONDS },
    );
  }

  private challengeOf(token: string, ceremony: Ceremony, userId: string | null): string {
    let payload: unknown;
    try {
      payload = this.jwt.verify(token, { secret: this.challengeSecret() });
    } catch {
      throw new BadRequestException(EXPIRED);
    }
    if (!isRecord(payload)) throw new BadRequestException(EXPIRED);
    const { challenge } = payload;
    const ours = payload['ceremony'] === ceremony && payload['userId'] === userId;
    if (!ours || typeof challenge !== 'string') throw new BadRequestException(EXPIRED);
    return challenge;
  }
}
