import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  isAdmin,
  normalizeUsername,
  profileImageError,
  type Account,
  type ProfileImageKind,
  type PublicProfile,
  type UsernameAvailability,
} from '@blubbio/shared';
import { Repository } from 'typeorm';
import { BlobStorage } from '../common/blob-storage';
import { RankedService } from '../ranked/ranked.service';
import { sniffImageType } from '../common/image-type';
import { Players } from './players';
import { UserEntity } from './user.entity';

export interface UploadedImage {
  buffer: Buffer;
  size: number;
}

function toAccount(user: UserEntity): Account {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    createdAt: user.createdAt.toISOString(),
    avatarUrl: user.avatarUrl,
    bannerUrl: user.bannerUrl,
  };
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly blobs: BlobStorage,
    private readonly ranked: RankedService,
    private readonly players: Players,
  ) {}

  async usernameAvailability(username: string): Promise<UsernameAvailability> {
    const taken = await this.players.named(username);
    return { username: normalizeUsername(username), available: taken === null };
  }

  async profile(username: string): Promise<PublicProfile> {
    return this.profileOf(await this.players.player(username));
  }

  async profileOf(user: UserEntity): Promise<PublicProfile> {
    return {
      username: user.username,
      isAdmin: isAdmin(user),
      avatarUrl: user.avatarUrl,
      bannerUrl: user.bannerUrl,
      joinedAt: user.createdAt.toISOString(),
      ranked: await this.ranked.standing(user.id),
    };
  }

  async account(id: string): Promise<Account> {
    return toAccount(await this.findUser(id));
  }

  async setImage(
    id: string,
    kind: ProfileImageKind,
    file: UploadedImage | undefined,
  ): Promise<Account> {
    if (!file) throw new BadRequestException('Choose an image.');
    const type = sniffImageType(file.buffer);
    const error = profileImageError(type ?? '', file.size);
    if (type === null || error !== null) throw new BadRequestException(error);

    const user = await this.findUser(id);
    const extension = type.replace('image/', '');
    const url = await this.blobs.upload(`${kind}s/${user.id}.${extension}`, file.buffer, type);
    return this.replaceImage(user, kind, url);
  }

  async removeImage(id: string, kind: ProfileImageKind): Promise<Account> {
    return this.replaceImage(await this.findUser(id), kind, null);
  }

  private async replaceImage(
    user: UserEntity,
    kind: ProfileImageKind,
    url: string | null,
  ): Promise<Account> {
    const previous = kind === 'avatar' ? user.avatarUrl : user.bannerUrl;
    const change = kind === 'avatar' ? { avatarUrl: url } : { bannerUrl: url };
    await this.users.update(user.id, change);
    if (previous !== null) await this.blobs.remove(previous);
    return toAccount({ ...user, ...change });
  }

  private async findUser(id: string): Promise<UserEntity> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }
}
