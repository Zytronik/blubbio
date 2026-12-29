import type { PlayStats } from '@blubbio/game';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  SOLO_FINISH,
  ratingsBefore,
  recordsOf,
  streakOf,
  type PlayTotals,
  type ProfileStats,
  type RankedStats,
  type SoloMode,
  type SoloStats,
} from '@blubbio/shared';
import { IsNull, Not, Repository, type SelectQueryBuilder } from 'typeorm';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { RankedService } from '../ranked/ranked.service';
import { Players } from '../users/players';
import { GameEntity } from './game.entity';
import { SoloBestsService, gameResult } from './solo-bests.service';

const SHOWN_MATCHES = 500;

function sum(stat: keyof PlayStats): string {
  return `COALESCE(SUM((game.stats->>'${stat}')::numeric), 0)::float`;
}

function highest(stat: keyof PlayStats): string {
  return `COALESCE(MAX((game.stats->>'${stat}')::numeric), 0)::float`;
}

@Injectable()
export class ProfileStatsService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    private readonly players: Players,
    private readonly soloBests: SoloBestsService,
    private readonly gameSettings: GameSettingsService,
    private readonly ranked: RankedService,
  ) {}

  async of(username: string): Promise<ProfileStats> {
    const { id: userId, country } = await this.players.player(username);
    const [totals, sprint, highscore, survival, ranked] = await Promise.all([
      this.totals(this.gamesOf(userId)),
      this.season(userId, 'sprint'),
      this.season(userId, 'highscore'),
      this.season(userId, 'survival'),
      this.rankedStats(userId, country),
    ]);
    return { country, totals, solo: { sprint, highscore, survival }, ranked };
  }

  async ofMode(username: string, mode: SoloMode, seasonId?: number): Promise<SoloStats> {
    const { id: userId } = await this.players.player(username);
    return this.season(userId, mode, seasonId);
  }

  private gamesOf(userId: string): SelectQueryBuilder<GameEntity> {
    return this.games.createQueryBuilder('game').where('game.userId = :userId', { userId });
  }

  private async totals(games: SelectQueryBuilder<GameEntity>): Promise<PlayTotals> {
    const totals = await games
      .select('COUNT(*)::int', 'games')
      .addSelect('COALESCE(SUM(game.durationMs), 0)::float', 'playtimeMs')
      .addSelect(sum('shots'), 'shots')
      .addSelect(`${sum('cleared')} + ${sum('dropped')}`, 'cleared')
      .addSelect(sum('wallBounces'), 'wallBounces')
      .addSelect(sum('perfectClears'), 'perfectClears')
      .addSelect(highest('maxCombo'), 'maxCombo')
      .addSelect(highest('largestClear'), 'largestClear')
      .addSelect(sum('attack'), 'attack')
      .getRawOne<PlayTotals>();
    if (!totals) throw new Error('Adding up games always gives one row.');
    return totals;
  }

  private async season(
    userId: string,
    mode: SoloMode,
    seasonId = this.gameSettings.currentFor(mode).seasonId,
  ): Promise<SoloStats> {
    const [totals, best, average, runs] = await Promise.all([
      this.totals(this.finished(userId, mode, seasonId)),
      this.soloBests.run(userId, mode, seasonId),
      this.finished(userId, mode, seasonId)
        .select(`ROUND(AVG(${gameResult(mode)}))::float`, 'average')
        .getRawOne<{ average: number | null }>(),
      this.finished(userId, mode, seasonId)
        .select('game.playedAt', 'playedAt')
        .addSelect(gameResult(mode), 'value')
        .orderBy('game.playedAt', 'ASC')
        .getRawMany<{ playedAt: Date; value: number }>(),
    ]);
    return {
      season: seasonId,
      totals,
      best,
      average: average?.average ?? null,
      records: recordsOf(
        mode,
        runs.map(({ playedAt, value }) => ({ at: playedAt.toISOString(), value })),
      ),
    };
  }

  private finished(
    userId: string,
    mode: SoloMode,
    seasonId: number,
  ): SelectQueryBuilder<GameEntity> {
    return this.gamesOf(userId)
      .innerJoin('game.settings', 'settings')
      .andWhere('game.mode = :mode', { mode })
      .andWhere('game.status = :finish', { finish: SOLO_FINISH[mode] })
      .andWhere('settings.seasonId = :seasonId', { seasonId });
  }

  private async rankedStats(userId: string, country: string | null): Promise<RankedStats> {
    const [contenders, leader, places, totals, standing, rows] = await Promise.all([
      this.ranked.contenders(country),
      this.ranked.leader(),
      this.ranked.placesOverTime(userId),
      this.totals(this.gamesOf(userId).andWhere('game.ratingChange IS NOT NULL')),
      this.ranked.standing(userId),
      this.games.find({
        select: { id: true, status: true, ratingChange: true, playedAt: true },
        where: { userId, ratingChange: Not(IsNull()) },
        order: { playedAt: 'ASC' },
      }),
    ]);
    const shared = { standing, ...contenders, leader, places, totals };
    if (!standing) return { ...shared, ratings: [], highest: null, streak: 0 };
    const [, ...after] = ratingsBefore(
      standing.rating,
      rows.map(({ ratingChange }) => ratingChange ?? 0),
    );
    const ratings = rows.map(({ playedAt }, index) => ({
      at: playedAt.toISOString(),
      value: after[index] ?? standing.rating,
    }));
    return {
      ...shared,
      ratings: ratings.slice(-SHOWN_MATCHES),
      highest: Math.max(standing.rating, ...after),
      streak: streakOf(rows.map(({ status }) => status === 'won')),
    };
  }
}
