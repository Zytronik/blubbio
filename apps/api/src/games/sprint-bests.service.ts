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
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';
import { SprintBestEntity } from './sprint-best.entity';

type Best = Pick<SprintBestEntity, 'settingsId' | 'timeMs' | 'achievedAt' | 'country'>;

function toEntry(
  rank: number,
  { username, avatarUrl }: Pick<UserEntity, 'username' | 'avatarUrl'>,
  time: number,
  shotsPerSecond: number,
  achievedAt: Date,
  { id, replayId }: Pick<GameEntity, 'id' | 'replayId'>,
): SprintLeaderboardEntry {
  return {
    rank,
    username,
    avatarUrl,
    time,
    shotsPerSecond,
    achievedAt: achievedAt.toISOString(),
    replayGameId: replayId === null ? null : id,
  };
}

function bestEntry(best: SprintBestEntity, rank: number): SprintLeaderboardEntry {
  return toEntry(rank, best.user, best.timeMs, best.shotsPerSecond, best.achievedAt, best.game);
}

@Injectable()
export class SprintBestsService {
  constructor(
    @InjectRepository(SprintBestEntity)
    private readonly sprintBests: Repository<SprintBestEntity>,
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
  ) {}

  // In the season of the settings the game was played with
  async record(
    game: GameEntity,
    settingsId: number,
    country: string | null,
  ): Promise<SprintResult> {
    const previous = await this.sprintBests.findOneBy({ userId: game.userId, settingsId });
    // One statement, so two sprints finishing at once can't replace a faster time.
    await this.sprintBests.query(
      `INSERT INTO "sprint_bests"
         ("user_id", "settings_id", "game_id", "time_ms", "shots_per_second", "achieved_at",
          "country")
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT ("user_id", "settings_id") DO UPDATE SET
         "game_id" = EXCLUDED."game_id",
         "time_ms" = EXCLUDED."time_ms",
         "shots_per_second" = EXCLUDED."shots_per_second",
         "achieved_at" = EXCLUDED."achieved_at",
         "country" = EXCLUDED."country"
       WHERE "sprint_bests"."time_ms" > EXCLUDED."time_ms"`,
      [
        game.userId,
        settingsId,
        game.id,
        game.durationMs,
        game.stats.shotsPerSecond,
        game.playedAt,
        country,
      ],
    );
    const best: Best =
      previous && previous.timeMs <= game.durationMs
        ? previous
        : { settingsId, timeMs: game.durationMs, achievedAt: game.playedAt, country };
    return {
      time: game.durationMs,
      previousBest: previous?.timeMs ?? null,
      rank: await this.rank(best, 'global'),
    };
  }

  // Global: everyone's best. National: only the player's country; empty when it's unknown.
  async leaderboard(
    player: SessionUser,
    scope: LeaderboardScope,
    settingsId: number,
  ): Promise<SprintLeaderboard> {
    if (scope === 'national' && player.country === null) return { entries: [], you: null };
    const where: FindOptionsWhere<SprintBestEntity> =
      scope === 'national' ? { settingsId, country: player.country ?? '' } : { settingsId };
    const bests = await this.sprintBests.find({
      where,
      relations: { user: true, game: true },
      // Every primary column: with a join and a limit, TypeORM pages by them.
      select: {
        userId: true,
        settingsId: true,
        timeMs: true,
        shotsPerSecond: true,
        achievedAt: true,
        user: { id: true, username: true, avatarUrl: true },
        game: { id: true, replayId: true },
      },
      order: { timeMs: 'ASC', achievedAt: 'ASC' },
      take: SPRINT_LEADERBOARD_SIZE,
    });
    const entries = bests.map((best, index) => bestEntry(best, index + 1));
    if (!isRegistered(player) || bests.some((best) => best.userId === player.id)) {
      return { entries, you: null };
    }
    const own = await this.sprintBests.findOne({
      where: { userId: player.id, ...where },
      relations: { user: true, game: true },
    });
    return { entries, you: own ? bestEntry(own, await this.rank(own, scope)) : null };
  }

  // The player's own won sprints of the season, fastest first: their personal leaderboard.
  async own(player: SessionUser, settingsId: number): Promise<SprintLeaderboard> {
    const games = await this.games.find({
      where: { userId: player.id, mode: 'sprint', status: 'won', settingsId },
      relations: { user: true },
      select: {
        id: true,
        replayId: true,
        durationMs: true,
        stats: true,
        playedAt: true,
        user: { id: true, username: true, avatarUrl: true },
      },
      order: { durationMs: 'ASC', playedAt: 'ASC' },
      take: SPRINT_LEADERBOARD_SIZE,
    });
    const entries = games.map((game, index) =>
      toEntry(
        index + 1,
        game.user,
        game.durationMs,
        game.stats.shotsPerSecond,
        game.playedAt,
        game,
      ),
    );
    return { entries, you: null };
  }

  // 1 + the bests ahead: faster, or as fast but earlier. Uses the time indexes.
  private async rank(best: Best, scope: LeaderboardScope): Promise<number> {
    const query = this.sprintBests
      .createQueryBuilder('best')
      .where('best.settingsId = :settingsId', { settingsId: best.settingsId })
      .andWhere('(best.timeMs < :time OR (best.timeMs = :time AND best.achievedAt < :at))', {
        time: best.timeMs,
        at: best.achievedAt,
      });
    if (scope === 'national') query.andWhere('best.country = :country', { country: best.country });
    return (await query.getCount()) + 1;
  }
}
