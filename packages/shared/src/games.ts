import type { GameInput, GameOutcome, HandlingSettings, PlayStats } from '@blubbio/game';

export const GAME_MODES = ['sprint'] as const;
export type GameMode = (typeof GAME_MODES)[number];

export const MAX_GAME_INPUTS = 20_000;
export const SPRINT_LEADERBOARD_SIZE = 50;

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
