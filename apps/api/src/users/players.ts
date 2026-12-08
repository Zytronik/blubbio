import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { usernameKey } from '@blubbio/shared';
import { Repository } from 'typeorm';
import { UserEntity } from './user.entity';

@Injectable()
export class Players {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  named(username: string): Promise<UserEntity | null> {
    return this.users.findOneBy({ usernameKey: usernameKey(username) });
  }

  async player(username: string): Promise<UserEntity> {
    const user = await this.named(username);
    if (!user || user.bannedAt !== null) {
      throw new NotFoundException(`There's no player called ${username}.`);
    }
    return user;
  }
}
