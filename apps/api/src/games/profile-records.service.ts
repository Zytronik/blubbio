import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { ProfileBest, ProfileRecords, SoloMode } from '@blubbio/shared';
import { Repository } from 'typeorm';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { Players } from '../users/players';
import { GameEntity } from './game.entity';
import { SoloBestsService } from './solo-bests.service';

@Injectable()
export class ProfileRecordsService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    private readonly players: Players,
    private readonly soloBests: SoloBestsService,
    private readonly gameSettings: GameSettingsService,
  ) {}

  async of(username: string): Promise<ProfileRecords> {
    const { id: userId, country } = await this.players.player(username);
    const [bests, playtimeMs] = await Promise.all([
      this.bests(userId),
      this.games.sum('durationMs', { userId }),
    ]);
    return { bests, playtimeMs: playtimeMs ?? 0, country };
  }

  async bests(userId: string): Promise<ProfileRecords['bests']> {
    const [sprint, highscore, survival] = await Promise.all([
      this.best(userId, 'sprint'),
      this.best(userId, 'highscore'),
      this.best(userId, 'survival'),
    ]);
    return { sprint, highscore, survival };
  }

  private best(userId: string, mode: SoloMode): Promise<ProfileBest | null> {
    const { seasonId } = this.gameSettings.currentFor(mode);
    return this.soloBests.places(userId, mode, seasonId);
  }
}
