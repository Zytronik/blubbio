import type { GameInput, HandlingSettings, PlayStats } from '@blubbio/game';

/** Modes whose games are recorded; more join as they're built */
export const GAME_MODES = ['sprint'] as const;
export type GameMode = (typeof GAME_MODES)[number];

/** A sprint takes a few hundred inputs; this leaves room for slow, fiddly games. */
export const MAX_GAME_INPUTS = 20_000;
export const SPRINT_LEADERBOARD_SIZE = 50;

/**
 * Body of `POST /api/games`: what the API needs to play a finished game again. It uses the mode's
 * own settings and counts the stats itself.
 */
export interface GameSubmission {
  mode: GameMode;
  /** `GAME_RULES_VERSION` the game was played under */
  rulesVersion: number;
  /** 0 to 2³² − 1 */
  seed: number;
  handling: HandlingSettings;
  inputs: GameInput[];
}

/** A won sprint's place */
export interface SprintResult {
  /** Ms */
  time: number;
  /** The player's best before this game; `null` for their first finished sprint */
  previousBest: number | null;
  /** The player's place on the leaderboard with their best time, 1 being first */
  rank: number;
}

/** Response of `POST /api/games` */
export interface GameRecord {
  id: string;
  mode: GameMode;
  status: 'won' | 'lost';
  /** Ms from the countdown's end to the game's */
  duration: number;
  stats: PlayStats;
  /** ISO 8601 */
  playedAt: string;
  /** Won sprints only */
  sprint: SprintResult | null;
}

export interface SprintLeaderboardEntry {
  rank: number;
  username: string;
  avatarUrl: string | null;
  /** Ms */
  time: number;
  shotsPerSecond: number;
  /** ISO 8601 */
  achievedAt: string;
}

/** Response of `GET /api/sprint/leaderboard` */
export interface SprintLeaderboard {
  /** The best players' best times, fastest first */
  entries: SprintLeaderboardEntry[];
  /** The asking player's own best when it's not among the entries; `null` without one */
  you: SprintLeaderboardEntry | null;
}
