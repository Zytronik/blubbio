import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { parseSettings, type PlayerSettings } from '@blubbio/shared';
import { Repository } from 'typeorm';
import { UserEntity } from '../users/user.entity';

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async get(userId: string): Promise<PlayerSettings> {
    const user = await this.users.findOne({
      where: { id: userId },
      select: { id: true, settings: true },
    });
    if (!user) throw new NotFoundException('Account not found.');
    return parseSettings(user.settings);
  }

  /** Stores only known fields. */
  async save(userId: string, settings: PlayerSettings): Promise<PlayerSettings> {
    const parsed = parseSettings(settings);
    const { affected } = await this.users.update(userId, { settings: parsed });
    if (!affected) throw new NotFoundException('Account not found.');
    return parsed;
  }
}
