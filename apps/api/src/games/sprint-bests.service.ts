import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  SPRINT_LEADERBOARD_SIZE,
  type SessionUser,
  type SprintLeaderboard,
  type SprintLeaderboardEntry,
  type SprintResult,
} from '@blubbio/shared';
import { Repository } from 'typeorm';
import type { GameEntity } from './game.entity';
import { SprintBestEntity } from './sprint-best.entity';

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
  ) {}

  async record(game: GameEntity): Promise<SprintResult> {
    const previous = await this.sprintBests.findOneBy({ userId: game.userId });
    // One statement, so two sprints finishing at once can't replace a faster time with a slower one.
    await this.sprintBests.query(
      `INSERT INTO "sprint_bests" ("user_id", "game_id", "time_ms", "shots_per_second", "achieved_at")
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT ("user_id") DO UPDATE SET
         "game_id" = EXCLUDED."game_id",
         "time_ms" = EXCLUDED."time_ms",
         "shots_per_second" = EXCLUDED."shots_per_second",
         "achieved_at" = EXCLUDED."achieved_at"
       WHERE "sprint_bests"."time_ms" > EXCLUDED."time_ms"`,
      [game.userId, game.id, game.durationMs, game.stats.shotsPerSecond, game.playedAt],
    );
    const best =
      previous && previous.timeMs <= game.durationMs
        ? previous
        : { timeMs: game.durationMs, achievedAt: game.playedAt };
    return {
      time: game.durationMs,
      previousBest: previous?.timeMs ?? null,
      rank: await this.rank(best),
    };
  }
  async leaderboard(player: SessionUser): Promise<SprintLeaderboard> {
    const bests = await this.sprintBests.find({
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
    if (player.role !== 'user' || bests.some((best) => best.userId === player.id)) {
      return { entries, you: null };
    }
    const own = await this.sprintBests.findOne({
      where: { userId: player.id },
      relations: { user: true },
    });
    return { entries, you: own ? toEntry(own, await this.rank(own)) : null };
  }
  private async rank(best: Pick<SprintBestEntity, 'timeMs' | 'achievedAt'>): Promise<number> {
    const ahead = await this.sprintBests
      .createQueryBuilder('best')
      .where('best.timeMs < :time OR (best.timeMs = :time AND best.achievedAt < :at)', {
        time: best.timeMs,
        at: best.achievedAt,
      })
      .getCount();
    return ahead + 1;
  }
}
