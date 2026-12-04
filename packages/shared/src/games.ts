import {
  SPRINT_SETTINGS,
  type GameInput,
  type GameOutcome,
  type GameSettings,
  type HandlingSettings,
  type PlayStats,
} from '@blubbio/game';

export const GAME_MODES = ['sprint'] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const MODE_SETTINGS: Readonly<Record<GameMode, GameSettings>> = { sprint: SPRINT_SETTINGS };

export const MAX_GAME_INPUTS = 20_000;
export const SPRINT_LEADERBOARD_SIZE = 50;

// `national`: the asking player's country only. A player's own times have their own route.
export const LEADERBOARD_SCOPES = ['global', 'national'] as const;
export type LeaderboardScope = (typeof LEADERBOARD_SCOPES)[number];

export interface SprintLeaderboardQuery {
  scope: LeaderboardScope;
}

export interface GameSubmission {
  mode: GameMode;
  rulesVersion: number;
  seed: number;
  handling: HandlingSettings;
  inputs: GameInput[];
}

export interface SprintResult {
  time: number;
  previousBest: number | null;
  rank: number;
}

export interface GameRecord {
  id: string;
  mode: GameMode;
  status: GameOutcome;
  duration: number;
  stats: PlayStats;
  playedAt: string;
  sprint: SprintResult | null;
}

export interface SprintLeaderboardEntry {
  rank: number;
  username: string;
  avatarUrl: string | null;
  time: number;
  shotsPerSecond: number;
  achievedAt: string;
}

export interface SprintLeaderboard {
  entries: SprintLeaderboardEntry[];
  you: SprintLeaderboardEntry | null;
}
