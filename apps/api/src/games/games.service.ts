import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_RULES_VERSION,
  type GameOutcome,
  type GameSummary,
  type MatchReplay,
  summarizeMatch,
  summarizeReplay,
} from '@blubbio/game';
import {
  SOLO_SETTINGS,
  type GameMode,
  type GameRecord,
  type GameSubmission,
  type RoomPlayer,
  type SessionUser,
} from '@blubbio/shared';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { GameEntity } from './game.entity';
import { SprintBestsService } from './sprint-bests.service';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    private readonly sprintBests: SprintBestsService,
  ) {}

  async submit(player: SessionUser, submission: GameSubmission): Promise<GameRecord> {
    const summary = this.replay(submission);
    if (summary.status === 'playing') throw new BadRequestException("This game didn't end.");
    const game = await this.games.save(
      this.newGame(player.id, submission.mode, summary.status, summary),
    );
    const sprint =
      game.mode === 'sprint' && game.status === 'won'
        ? await this.sprintBests.record(game, player.country)
        : null;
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

  // One game per registered player, counted from the server's own match. A draw is lost by both.
  async recordVersus(
    players: RoomPlayer[],
    replay: MatchReplay,
    winner: number | null,
  ): Promise<void> {
    const summaries = summarizeMatch(replay);
    const games = players.flatMap((player, seat) => {
      const summary = summaries[seat];
      if (player.isGuest || !summary) return [];
      return this.newGame(player.id, 'versus', seat === winner ? 'won' : 'lost', summary);
    });
    if (games.length > 0) await this.games.save(games);
  }

  private newGame(
    userId: string,
    mode: GameMode,
    status: GameOutcome,
    { duration, stats }: GameSummary,
  ): GameEntity {
    return this.games.create({
      id: randomUUID(),
      userId,
      mode,
      status,
      durationMs: duration,
      stats,
    });
  }

  private replay(submission: GameSubmission): GameSummary {
    if (submission.rulesVersion !== GAME_RULES_VERSION) {
      throw new ConflictException('This game was played under older rules. Reload the page.');
    }
    try {
      return summarizeReplay({
        rulesVersion: submission.rulesVersion,
        settings: SOLO_SETTINGS[submission.mode],
        handling: submission.handling,
        seed: submission.seed,
        inputs: submission.inputs,
        duration: submission.inputs.at(-1)?.t ?? 0,
      });
    } catch {
      throw new BadRequestException("These inputs can't be played.");
    }
  }
}
