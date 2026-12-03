import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_RULES_VERSION,
  type GameSettings,
  type GameSummary,
  SPRINT_SETTINGS,
  summarizeReplay,
} from '@blubbio/game';
import type { GameMode, GameRecord, GameSubmission, SessionUser } from '@blubbio/shared';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { GameEntity } from './game.entity';
import { SprintBestsService } from './sprint-bests.service';

const MODE_SETTINGS: Readonly<Record<GameMode, GameSettings>> = { sprint: SPRINT_SETTINGS };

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
      this.games.create({
        id: randomUUID(),
        userId: player.id,
        mode: submission.mode,
        status: summary.status,
        durationMs: summary.duration,
        stats: summary.stats,
      }),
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
}
