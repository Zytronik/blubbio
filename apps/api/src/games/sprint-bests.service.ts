import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  isRegistered,
  SPRINT_LEADERBOARD_SIZE,
  type LeaderboardScope,
  type SessionUser,
  type SprintLeaderboard,
  type SprintLeaderboardEntry,
  type SprintResult,
} from '@blubbio/shared';
import { type FindOptionsWhere, Repository } from 'typeorm';
import { GameEntity } from './game.entity';
import { SprintBestEntity } from './sprint-best.entity';

type Best = Pick<SprintBestEntity, 'timeMs' | 'achievedAt' | 'country'>;

function toEntry(best: SprintBestEntity, rank: number): SprintLeaderboardEntry {
  return {
    rank,
    username: best.user.username,
    avatarUrl: best.user.avatarUrl,
    time: best.timeMs,
    shotsPerSecond: best.shotsPerSecond,
    achievedAt: best.achievedAt.toISOString(),
  };
}

@Injectable()
export class SprintBestsService {
  constructor(
    @InjectRepository(SprintBestEntity)
    private readonly sprintBests: Repository<SprintBestEntity>,
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
  ) {}

  async record(game: GameEntity, country: string | null): Promise<SprintResult> {
    const previous = await this.sprintBests.findOneBy({ userId: game.userId });
    // One statement, so two sprints finishing at once can't replace a faster time.
    await this.sprintBests.query(
      `INSERT INTO "sprint_bests"
         ("user_id", "game_id", "time_ms", "shots_per_second", "achieved_at", "country")
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT ("user_id") DO UPDATE SET
         "game_id" = EXCLUDED."game_id",
         "time_ms" = EXCLUDED."time_ms",
         "shots_per_second" = EXCLUDED."shots_per_second",
         "achieved_at" = EXCLUDED."achieved_at",
         "country" = EXCLUDED."country"
       WHERE "sprint_bests"."time_ms" > EXCLUDED."time_ms"`,
      [game.userId, game.id, game.durationMs, game.stats.shotsPerSecond, game.playedAt, country],
    );
    const best: Best =
      previous && previous.timeMs <= game.durationMs
        ? previous
        : { timeMs: game.durationMs, achievedAt: game.playedAt, country };
    return {
      time: game.durationMs,
      previousBest: previous?.timeMs ?? null,
      rank: await this.rank(best, 'global'),
    };
  }

  // Global: everyone's best. National: only the player's country; empty when it's unknown.
  async leaderboard(player: SessionUser, scope: LeaderboardScope): Promise<SprintLeaderboard> {
    if (scope === 'national' && player.country === null) return { entries: [], you: null };
    const where: FindOptionsWhere<SprintBestEntity> =
      scope === 'national' ? { country: player.country ?? '' } : {};
    const bests = await this.sprintBests.find({
      where,
      relations: { user: true },
      select: {
        userId: true,
        timeMs: true,
        shotsPerSecond: true,
        achievedAt: true,
        user: { id: true, username: true, avatarUrl: true },
      },
      order: { timeMs: 'ASC', achievedAt: 'ASC' },
      take: SPRINT_LEADERBOARD_SIZE,
    });
    const entries = bests.map((best, index) => toEntry(best, index + 1));
    if (!isRegistered(player) || bests.some((best) => best.userId === player.id)) {
      return { entries, you: null };
    }
    const own = await this.sprintBests.findOne({
      where: { userId: player.id, ...where },
      relations: { user: true },
    });
    return { entries, you: own ? toEntry(own, await this.rank(own, scope)) : null };
  }

  // The player's own won sprints, fastest first: their personal leaderboard.
  async own(player: SessionUser): Promise<SprintLeaderboard> {
    const games = await this.games.find({
      where: { userId: player.id, mode: 'sprint', status: 'won' },
      relations: { user: true },
      select: {
        id: true,
        durationMs: true,
        stats: true,
        playedAt: true,
        user: { id: true, username: true, avatarUrl: true },
      },
      order: { durationMs: 'ASC', playedAt: 'ASC' },
      take: SPRINT_LEADERBOARD_SIZE,
    });
    const entries = games.map((game, index) => ({
      rank: index + 1,
      username: game.user.username,
      avatarUrl: game.user.avatarUrl,
      time: game.durationMs,
      shotsPerSecond: game.stats.shotsPerSecond,
      achievedAt: game.playedAt.toISOString(),
    }));
    return { entries, you: null };
  }

  // 1 + the bests ahead: faster, or as fast but earlier. Uses the time indexes.
  private async rank(best: Best, scope: LeaderboardScope): Promise<number> {
    const query = this.sprintBests
      .createQueryBuilder('best')
      .where('(best.timeMs < :time OR (best.timeMs = :time AND best.achievedAt < :at))', {
        time: best.timeMs,
        at: best.achievedAt,
      });
    if (scope === 'national') query.andWhere('best.country = :country', { country: best.country });
    return (await query.getCount()) + 1;
  }
}
