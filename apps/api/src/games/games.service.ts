import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_RULES_VERSION,
  type GameOutcome,
  type GameSummary,
  type MatchReplay,
  type Replay,
  boardReplays,
  encodeInputs,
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
import { ReplayEntity, type ReplaySeatPlayer, type ReplaySeriesRound } from './replay.entity';
import { SprintBestsService } from './sprint-bests.service';

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    private readonly sprintBests: SprintBestsService,
  ) {}

  async submit(player: SessionUser, submission: GameSubmission): Promise<GameRecord> {
    const replay = this.soloReplay(submission);
    const summary = this.summarize(replay);
    // A solo game that wasn't finished is only offered as a download.
    if (summary.status !== 'won') throw new BadRequestException('Only finished games are saved.');
    const game = this.newGame(player.id, submission.mode, summary.status, summary, 0);
    await this.save(
      submission.mode,
      [{ userId: player.id, username: player.username }],
      [{ ...replay, duration: summary.duration }],
      [game],
    );
    const sprint =
      game.mode === 'sprint' ? await this.sprintBests.record(game, player.country) : null;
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

  // One game per registered player, counted from the server's own match, and one replay they
  // share. A draw is lost by both.
  async recordVersus(
    players: RoomPlayer[],
    replay: MatchReplay,
    winner: number | null,
    series: ReplaySeriesRound | null,
  ): Promise<void> {
    const summaries = summarizeMatch(replay);
    const games = players.flatMap((player, seat) => {
      const summary = summaries[seat];
      if (player.isGuest || !summary) return [];
      return this.newGame(player.id, 'versus', seat === winner ? 'won' : 'lost', summary, seat);
    });
    const seats = players.map((player) => ({
      userId: player.isGuest ? null : player.id,
      username: player.username,
    }));
    await this.save('versus', seats, boardReplays(replay), games, series);
  }

  private newGame(
    userId: string,
    mode: GameMode,
    status: GameOutcome,
    { duration, stats }: GameSummary,
    seat: number,
  ): GameEntity {
    return this.games.create({
      id: randomUUID(),
      userId,
      mode,
      status,
      durationMs: duration,
      stats,
      seat,
    });
  }

  // In one transaction, so the replay never exists without the games pointing at it.
  private async save(
    mode: GameMode,
    players: ReplaySeatPlayer[],
    boards: Replay[],
    games: GameEntity[],
    series: ReplaySeriesRound | null = null,
  ): Promise<void> {
    if (games.length === 0) return;
    const [first] = boards;
    if (!first) throw new RangeError('A replay has at least one board');
    await this.games.manager.transaction(async (manager) => {
      const replay = await manager.save(
        manager.create(ReplayEntity, {
          id: randomUUID(),
          mode,
          rulesVersion: first.rulesVersion,
          seed: first.seed,
          settings: first.settings,
          durationMs: first.duration,
          players,
          handlings: boards.map((board) => board.handling),
          inputs: boards.map((board) => encodeInputs(board.inputs)),
          seriesId: series?.id ?? null,
          seriesRound: series?.round ?? null,
        }),
      );
      for (const game of games) game.replayId = replay.id;
      await manager.save(games);
    });
  }

  private soloReplay(submission: GameSubmission): Replay {
    if (submission.rulesVersion !== GAME_RULES_VERSION) {
      throw new ConflictException('This game was played under older rules. Reload the page.');
    }
    return {
      rulesVersion: submission.rulesVersion,
      settings: SOLO_SETTINGS[submission.mode],
      handling: submission.handling,
      seed: submission.seed,
      inputs: submission.inputs,
      duration: submission.inputs.at(-1)?.t ?? 0,
    };
  }

  private summarize(replay: Replay): GameSummary {
    try {
      return summarizeReplay(replay);
    } catch {
      throw new BadRequestException("These inputs can't be played.");
    }
  }
}
