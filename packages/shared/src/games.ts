import {
  type GameOutcome,
  type HandlingSettings,
  type PlayStats,
  type PlayerInput,
} from '@blubbio/game';

export const GAME_MODES = ['sprint', 'versus'] as const;
export type GameMode = (typeof GAME_MODES)[number];
// Played alone and sent in by the player; versus games are recorded by the server.
export const SOLO_MODES = ['sprint'] as const satisfies readonly GameMode[];
export type SoloMode = (typeof SOLO_MODES)[number];

export const MAX_GAME_INPUTS = 20_000;
export const SPRINT_LEADERBOARD_SIZE = 50;

// `national`: the asking player's country only. A player's own times have their own route.
export const LEADERBOARD_SCOPES = ['global', 'national'] as const;
export type LeaderboardScope = (typeof LEADERBOARD_SCOPES)[number];

// `season`: a `ModeSettings` id of the sprint; the current one when left out.
export interface SprintLeaderboardQuery {
  scope: LeaderboardScope;
  season?: number;
}

export interface SprintSeasonQuery {
  season?: number;
}

// A sprint leaderboard: the games played with one version of the sprint settings
export interface SprintSeason {
  id: number;
  // ISO times; `until` is null for the current one.
  since: string;
  until: string | null;
}

// `settingsId`: the `ModeSettings` the game was played with
export interface GameSubmission {
  mode: SoloMode;
  settingsId: number;
  rulesVersion: number;
  seed: number;
  handling: HandlingSettings;
  inputs: PlayerInput[];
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
  // The game to watch at `/replays/:gameId`; null when it has no replay or is a guest's own
  replayGameId: string | null;
}

export interface SprintLeaderboard {
  entries: SprintLeaderboardEntry[];
  you: SprintLeaderboardEntry | null;
}
