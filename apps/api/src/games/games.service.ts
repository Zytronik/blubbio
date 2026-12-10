import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  GAME_RULES_VERSION,
  NO_OPTIONS,
  type GameSettings,
  type GameSummary,
  type MatchReplay,
  type Replay,
  type SoloOptions,
  applyOptions,
  boardReplays,
  combineStats,
  encodeInputs,
  summarizeReplay,
} from '@blubbio/game';
import {
  type GameMode,
  type GameRecord,
  type GameResult,
  type GameSubmission,
  type McpSeasonStats,
  SEASON_METRICS,
  type SeasonMetric,
  type Spread,
  type PlayedRound,
  type RoomPlayer,
  MAX_SOLO_DURATION_MS,
  SOLO_FINISH,
  type SessionUser,
  chosenOptionsError,
  matchDuration,
  replayFile,
  roundWins,
  type BySeat,
} from '@blubbio/shared';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { GameEntity } from './game.entity';
import { ReplayEntity, type ReplaySeatPlayer } from './replay.entity';
import { SoloBestsService } from './solo-bests.service';

const METRIC_SQL: Readonly<Record<SeasonMetric, string>> = {
  durationMs: 'game.duration_ms',
  score: "(game.stats ->> 'score')::float",
  shotsPerSecond: "(game.stats ->> 'shotsPerSecond')::float",
  cleared: "(game.stats ->> 'cleared')::float",
  maxCombo: "(game.stats ->> 'maxCombo')::float",
  attack: "(game.stats ->> 'attack')::float",
};

type SeasonRow = { games: string; players: string; won: string } & Record<
  SeasonMetric,
  number[] | null
>;

function twoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

function spreadOf(values: number[] | null): Spread {
  const [p10 = 0, median = 0, p90 = 0] = values ?? [];
  return { p10: twoDecimals(p10), median: twoDecimals(median), p90: twoDecimals(p90) };
}

export interface MatchRound {
  replay: MatchReplay;
  winner: number | null;
}

interface MatchOutcome {
  winner: number | null;
  season: number | null;
  ratingChanges: BySeat<number> | null;
}

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    private readonly soloBests: SoloBestsService,
    private readonly gameSettings: GameSettingsService,
  ) {}

  async submit(player: SessionUser, submission: GameSubmission): Promise<GameRecord> {
    const { mode, headStart } = submission;
    const played = await this.gameSettings.find(submission.settingsId, mode);
    if (!played) throw new BadRequestException('These game settings are unknown. Reload the page.');
    const optionsError = chosenOptionsError(played.settings, submission);
    if (optionsError !== null) throw new BadRequestException(optionsError);
    const replay = this.soloReplay(submission, applyOptions(played.settings, submission));
    const summary = this.summarize(replay);
    if (summary.status !== SOLO_FINISH[mode]) {
      throw new BadRequestException('Only finished games are saved.');
    }
    const game = this.newGame(player.id, mode, summary.status, summary, 0, played.id, {
      headStart,
    });
    await this.save(
      mode,
      [{ userId: player.id, username: player.username }],
      [{ boards: [{ ...replay, duration: summary.duration }], winner: 0 }],
      [game],
    );
    return {
      id: game.id,
      mode: game.mode,
      status: summary.status,
      duration: game.durationMs,
      stats: game.stats,
      headStart,
      playedAt: game.playedAt.toISOString(),
      best: await this.soloBests.record(mode, game, played.id, player.country),
    };
  }

  async seasonPlay(seasonIds: number[]): Promise<Map<number, { games: number; players: number }>> {
    const rows = await this.games
      .createQueryBuilder('game')
      .select('game.settingsId', 'season')
      .addSelect('COUNT(DISTINCT COALESCE(game.replayId, game.id))', 'games')
      .addSelect('COUNT(DISTINCT game.userId)', 'players')
      .where('game.settingsId IN (:...seasonIds)', { seasonIds })
      .groupBy('game.settingsId')
      .getRawMany<{ season: number; games: string; players: string }>();
    return new Map(
      rows.map(({ season, games, players }) => [
        Number(season),
        { games: Number(games), players: Number(players) },
      ]),
    );
  }

  async seasonStats(mode: GameMode, season: number): Promise<McpSeasonStats> {
    const spreads = SEASON_METRICS.map(
      (metric) =>
        `percentile_cont(ARRAY[0.1, 0.5, 0.9]) WITHIN GROUP (ORDER BY ${METRIC_SQL[metric]}) AS "${metric}"`,
    );
    const row = await this.games
      .createQueryBuilder('game')
      .select('COUNT(DISTINCT COALESCE(game.replayId, game.id))', 'games')
      .addSelect('COUNT(DISTINCT game.userId)', 'players')
      .addSelect("COUNT(*) FILTER (WHERE game.status = 'won')", 'won')
      .addSelect(spreads.join(', '))
      .where('game.settingsId = :season AND game.mode = :mode', { season, mode })
      .getRawOne<SeasonRow>();
    const games = Number(row?.games ?? 0);
    return {
      mode,
      season,
      games,
      players: Number(row?.players ?? 0),
      won: Number(row?.won ?? 0),
      metrics:
        row && games > 0
          ? {
              durationMs: spreadOf(row.durationMs),
              score: spreadOf(row.score),
              shotsPerSecond: spreadOf(row.shotsPerSecond),
              cleared: spreadOf(row.cleared),
              maxCombo: spreadOf(row.maxCombo),
              attack: spreadOf(row.attack),
            }
          : null,
    };
  }

  async recordMatch(
    players: RoomPlayer[],
    rounds: MatchRound[],
    { winner, season, ratingChanges }: MatchOutcome,
  ): Promise<void> {
    const played = rounds.map(({ replay, winner: roundWinner }) => {
      const boards = boardReplays(replay);
      return { boards, winner: roundWinner, summaries: boards.map(summarizeReplay) };
    });
    const duration = played.reduce((total, round) => total + (round.boards[0]?.duration ?? 0), 0);
    const games = players.flatMap((player, seat) => {
      if (player.isGuest) return [];
      const status: GameResult = winner === null ? 'ended' : seat === winner ? 'won' : 'lost';
      const stats = played.flatMap((round) => round.summaries[seat]?.stats ?? []);
      const summary = { duration, stats: combineStats(stats, duration) };
      const game = this.newGame(player.id, 'versus', status, summary, seat, season);
      game.ratingChange = ratingChanges?.[seat] ?? null;
      return game;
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
    settingsId: number | null,
    { headStart }: SoloOptions = NO_OPTIONS,
  ): GameEntity {
    return this.games.create({
      id: randomUUID(),
      userId,
      mode,
      status,
      durationMs: duration,
      stats,
      seat,
      settingsId,
      headStartMs: headStart,
    });
  }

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
            ...(boards[0]?.rainbow !== undefined && {
              rainbows: boards.map((board) => board.rainbow ?? 0),
            }),
          })),
        }),
      );
      for (const game of games) game.replayId = replay.id;
      await manager.save(games);
    });
  }

  private soloReplay(submission: GameSubmission, settings: GameSettings): Replay {
    if (submission.rulesVersion !== GAME_RULES_VERSION) {
      throw new ConflictException('This game was played under older rules. Reload the page.');
    }
    return {
      rulesVersion: submission.rulesVersion,
      settings,
      handling: submission.handling,
      seed: submission.seed,
      inputs: submission.inputs,
      duration: Math.min(submission.duration, settings.timeLimit ?? MAX_SOLO_DURATION_MS),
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
