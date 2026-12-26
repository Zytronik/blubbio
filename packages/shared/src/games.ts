import {
  type GameOutcome,
  type GameSummary,
  type HandlingSettings,
  type PlayStats,
  type RecordedInput,
  type SoloOptions,
} from '@blubbio/game';
import type { IsoTime } from './units';

export const GAME_MODES = ['sprint', 'versus', 'highscore', 'survival'] as const;
export type GameMode = (typeof GAME_MODES)[number];
export const SOLO_MODES = [
  'sprint',
  'highscore',
  'survival',
] as const satisfies readonly GameMode[];
export type SoloMode = (typeof SOLO_MODES)[number];

export const MAX_GAME_INPUTS = 20_000;
export const MAX_SOLO_DURATION_MS = 3_600_000;
export const SOLO_LEADERBOARD_SIZE = 50;

export const SOLO_FINISH: Readonly<Record<SoloMode, GameOutcome>> = {
  sprint: 'won',
  highscore: 'won',
  survival: 'lost',
};

export const SOLO_RANKING: Readonly<Record<SoloMode, 'lowest' | 'highest'>> = {
  sprint: 'lowest',
  highscore: 'highest',
  survival: 'highest',
};

export function soloResult(
  mode: SoloMode,
  { duration, stats }: Pick<GameSummary, 'duration' | 'stats'>,
  { headStart }: Pick<SoloOptions, 'headStart'>,
): number {
  switch (mode) {
    case 'sprint':
      return duration;
    case 'highscore':
      return stats.score;
    case 'survival':
      return headStart + duration;
  }
}

export function isBetterResult(mode: SoloMode, result: number, than: number): boolean {
  return SOLO_RANKING[mode] === 'lowest' ? result < than : result > than;
}

export const LEADERBOARD_SCOPES = ['global', 'national'] as const;
export type LeaderboardScope = (typeof LEADERBOARD_SCOPES)[number];

export interface SoloSeasonQuery {
  season?: number;
}

export interface SoloLeaderboardQuery extends SoloSeasonQuery {
  scope: LeaderboardScope;
}

export interface Season {
  id: number;
  name: string;
  since: IsoTime;
  until: IsoTime | null;
}

export interface GameSubmission extends SoloOptions {
  mode: SoloMode;
  settingsId: number;
  rulesVersion: number;
  seed: number;
  handling: HandlingSettings;
  inputs: RecordedInput[];
  duration: number;
}

export interface SoloBest {
  result: number;
  previousBest: number | null;
  rank: number;
}

export interface GameRecord {
  id: string;
  mode: GameMode;
  status: GameOutcome;
  duration: number;
  stats: PlayStats;
  headStart: number;
  playedAt: string;
  best: SoloBest | null;
}

export function countCleared({ cleared, dropped }: Pick<PlayStats, 'cleared' | 'dropped'>): number {
  return cleared + dropped;
}

export interface SoloLeaderboardEntry {
  rank: number;
  username: string;
  avatarUrl: string | null;
  result: number;
  shotsPerSecond: number;
  maxCombo: number;
  bubblesCleared: number;
  headStart: number;
  achievedAt: string;
  replayGameId: string | null;
}

export interface SoloLeaderboard {
  entries: SoloLeaderboardEntry[];
  you: SoloLeaderboardEntry | null;
}

export const SEASON_METRICS = [
  'durationMs',
  'score',
  'shotsPerSecond',
  'cleared',
  'maxCombo',
  'attack',
] as const;
export type SeasonMetric = (typeof SEASON_METRICS)[number];

export function byMetric<T>(value: (metric: SeasonMetric) => T): Record<SeasonMetric, T> {
  return Object.fromEntries(SEASON_METRICS.map((metric) => [metric, value(metric)])) as Record<
    SeasonMetric,
    T
  >;
}

export interface Spread {
  p10: number;
  median: number;
  p90: number;
}

export interface SeasonStats {
  mode: GameMode;
  season: number;
  games: number;
  players: number;
  won: number;
  metrics: Record<SeasonMetric, Spread> | null;
}
