import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_RULES_VERSION,
  type GameSummary,
  type MatchReplay,
  type Replay,
  boardReplays,
  combineStats,
  encodeInputs,
  summarizeMatch,
  summarizeReplay,
} from '@blubbio/game';
import {
  SOLO_SETTINGS,
  type GameMode,
  type GameRecord,
  type GameResult,
  type GameSubmission,
  type PlayedRound,
  type RoomPlayer,
  type SessionUser,
  matchDuration,
  replayFile,
  roundWins,
} from '@blubbio/shared';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { GameEntity } from './game.entity';
import { ReplayEntity, type ReplaySeatPlayer } from './replay.entity';
import { SprintBestsService } from './sprint-bests.service';

// A round of a room's match, as the server played it
export interface MatchRound {
  replay: MatchReplay;
  winner: number | null;
}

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
      [{ boards: [{ ...replay, duration: summary.duration }], winner: 0 }],
      [game],
    );
    const sprint =
      game.mode === 'sprint' ? await this.sprintBests.record(game, player.country) : null;
    return {
      id: game.id,
      mode: game.mode,
      status: summary.status,
      duration: game.durationMs,
      stats: game.stats,
      playedAt: game.playedAt.toISOString(),
      sprint,
    };
  }

  // A whole match: one game per registered player, counted from the server's own rounds, and
  // one replay they share. A match the host ended has no winner.
  async recordMatch(
    players: RoomPlayer[],
    rounds: MatchRound[],
    winner: number | null,
  ): Promise<void> {
    const played = rounds.map(({ replay, winner: roundWinner }) => ({
      boards: boardReplays(replay),
      winner: roundWinner,
      summaries: summarizeMatch(replay),
    }));
    const duration = played.reduce((total, round) => total + (round.boards[0]?.duration ?? 0), 0);
    const games = players.flatMap((player, seat) => {
      if (player.isGuest) return [];
      const status: GameResult = winner === null ? 'ended' : seat === winner ? 'won' : 'lost';
      const stats = played.flatMap((round) => round.summaries[seat]?.stats ?? []);
      const summary = { duration, stats: combineStats(stats, duration) };
      return this.newGame(player.id, 'versus', status, summary, seat);
    });
    const seats = players.map((player) => ({
      userId: player.isGuest ? null : player.id,
      username: player.username,
    }));
    await this.save('versus', seats, played, games);
  }

  private newGame(
    userId: string,
    mode: GameMode,
    status: GameResult,
    { duration, stats }: Pick<GameSummary, 'duration' | 'stats'>,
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
    rounds: PlayedRound[],
    games: GameEntity[],
  ): Promise<void> {
    if (games.length === 0) return;
    const seats = players.map(({ userId, username }) => ({
      username,
      registered: userId !== null,
    }));
    const file = replayFile(mode, new Date().toISOString(), seats, rounds);
    await this.games.manager.transaction(async (manager) => {
      const replay = await manager.save(
        manager.create(ReplayEntity, {
          id: randomUUID(),
          mode,
          rulesVersion: file.rulesVersion,
          settings: file.settings,
          durationMs: matchDuration(file),
          players,
          wins: roundWins(file),
          rounds: file.rounds.map(({ seed, duration, winner, boards }) => ({
            seed,
            duration,
            winner,
            handlings: boards.map((board) => board.handling),
            inputs: boards.map((board) => encodeInputs(board.inputs)),
          })),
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
