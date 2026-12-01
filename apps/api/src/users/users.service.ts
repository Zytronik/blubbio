import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  normalizeUsername,
  profileImageError,
  usernameKey,
  type Account,
  type ProfileImageKind,
  type UsernameAvailability,
} from '@blubbio/shared';
import { del, put } from '@vercel/blob';
import { Repository } from 'typeorm';
import { sniffImageType } from '../common/image-type';
import { UserEntity } from './user.entity';

/** What multer hands over for an uploaded file */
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
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly config: ConfigService,
  ) {}

  async usernameAvailability(username: string): Promise<UsernameAvailability> {
    const taken = await this.users.existsBy({ usernameKey: usernameKey(username) });
    return { username: normalizeUsername(username), available: !taken };
  }

  async account(id: string): Promise<Account> {
    return toAccount(await this.findUser(id));
  }

  /** Stores the image in Vercel Blob and deletes the one it replaces. */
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
    const { url } = await put(`${kind}s/${user.id}.${extension}`, file.buffer, {
      access: 'public',
      contentType: type,
      // A new URL each time, so browsers and the CDN never show the old image.
      addRandomSuffix: true,
      token: this.blobToken(),
    });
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
    if (previous !== null) {
      // The account is already updated; a leftover file only costs storage.
      await del(previous, { token: this.blobToken() }).catch((error: unknown) => {
        this.logger.warn(`Could not delete ${previous}: ${String(error)}`);
      });
    }
    return toAccount({ ...user, ...change });
  }

  private async findUser(id: string): Promise<UserEntity> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Account not found.');
    return user;
  }

  private blobToken(): string {
    return this.config.getOrThrow<string>('BLOB_READ_WRITE_TOKEN');
  }
}
