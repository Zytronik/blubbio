import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  normalizeUsername,
  usernameKey,
  type Account,
  type UsernameAvailability,
} from '@blubbio/shared';
import { Repository } from 'typeorm';
import { UserEntity } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async usernameAvailability(username: string): Promise<UsernameAvailability> {
    const taken = await this.users.existsBy({ usernameKey: usernameKey(username) });
    return { username: normalizeUsername(username), available: !taken };
  }

  async account(id: string): Promise<Account> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('Account not found.');
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
