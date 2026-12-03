import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_RULES_VERSION,
  type GameSettings,
  type GameSummary,
  SPRINT_SETTINGS,
  summarizeReplay,
} from '@blubbio/game';
import {
  SPRINT_LEADERBOARD_SIZE,
  type GameMode,
  type GameRecord,
  type GameSubmission,
  type SessionUser,
  type SprintLeaderboard,
  type SprintLeaderboardEntry,
  type SprintResult,
} from '@blubbio/shared';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { GameEntity } from './game.entity';
import { SprintBestEntity } from './sprint-best.entity';

/** Each mode's settings: the API's own, whatever a submission might claim */
const MODE_SETTINGS: Readonly<Record<GameMode, GameSettings>> = { sprint: SPRINT_SETTINGS };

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
export class GamesService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    @InjectRepository(SprintBestEntity)
    private readonly sprintBests: Repository<SprintBestEntity>,
  ) {}

  /** Plays the game again from its inputs and keeps what it adds up to. */
  async submit(userId: string, submission: GameSubmission): Promise<GameRecord> {
    const summary = this.replay(submission);
    if (summary.status === 'playing') throw new BadRequestException("This game didn't end.");
    const game = await this.games.save(
      this.games.create({
        id: randomUUID(),
        userId,
        mode: submission.mode,
        status: summary.status,
        durationMs: summary.duration,
        stats: summary.stats,
      }),
    );
    const sprint =
      game.mode === 'sprint' && game.status === 'won' ? await this.recordSprint(game) : null;
    return {
      id: game.id,
      mode: game.mode,
      status: game.status,
      duration: game.durationMs,
      stats: game.stats,
      playedAt: game.playedAt.toISOString(),
      sprint,
    };
  }

  /** The fastest players, and the asking one's own best if it's further down */
  async sprintLeaderboard(player: SessionUser): Promise<SprintLeaderboard> {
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
    return { entries, you: own ? toEntry(own, await this.sprintRank(own)) : null };
  }

  private replay(submission: GameSubmission): GameSummary {
    if (submission.rulesVersion !== GAME_RULES_VERSION) {
      throw new ConflictException('This game was played under older rules. Reload the page.');
    }
    if (submission.inputs.some((input) => input.type === 'garbage')) {
      throw new BadRequestException('Solo games get no garbage from opponents.');
    }
    try {
      return summarizeReplay({
        rulesVersion: submission.rulesVersion,
        settings: MODE_SETTINGS[submission.mode],
        handling: submission.handling,
        seed: submission.seed,
        inputs: submission.inputs,
        duration: submission.inputs.at(-1)?.t ?? 0,
      });
    } catch {
      throw new BadRequestException("These inputs can't be played.");
    }
  }

  /** Keeps the sprint if it's the player's fastest; the check and the write are one statement. */
  private async recordSprint(game: GameEntity): Promise<SprintResult> {
    const previous = await this.sprintBests.findOneBy({ userId: game.userId });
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
      rank: await this.sprintRank(best),
    };
  }

  /** 1 + the bests ahead: faster, or as fast but earlier. Uses the time index. */
  private async sprintRank(best: Pick<SprintBestEntity, 'timeMs' | 'achievedAt'>): Promise<number> {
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
