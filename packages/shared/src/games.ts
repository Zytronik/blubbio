import {
  type GameOutcome,
  type GameSummary,
  type HandlingSettings,
  type ModId,
  type PlayStats,
  type PlayerInput,
  type SoloOptions,
} from '@blubbio/game';

export const GAME_MODES = ['sprint', 'versus', 'highscore', 'survival'] as const;
export type GameMode = (typeof GAME_MODES)[number];
// Played alone and sent in by the player; versus games are recorded by the server.
export const SOLO_MODES = [
  'sprint',
  'highscore',
  'survival',
] as const satisfies readonly GameMode[];
export type SoloMode = (typeof SOLO_MODES)[number];

// The ways a mode can be played, each with its own settings and leaderboard; the first is the
// default. Highscore's and survival's are prototypes, played side by side until one wins.
export const MODE_VARIANTS = {
  sprint: ['standard'],
  versus: ['standard', 'ranked'],
  highscore: ['steady', 'rising', 'timed', 'fading', 'mods'],
  survival: ['classic', 'headStart'],
} as const satisfies Readonly<Record<GameMode, readonly string[]>>;
export type Variant = (typeof MODE_VARIANTS)[GameMode][number];

export function isVariantOf(mode: GameMode, value: unknown): value is Variant {
  return (MODE_VARIANTS[mode] as readonly unknown[]).includes(value);
}

export function defaultVariant(mode: GameMode): Variant {
  return MODE_VARIANTS[mode][0];
}

export const MAX_GAME_INPUTS = 20_000;
// The longest a solo game is played for when it's sent in
export const MAX_SOLO_DURATION_MS = 3_600_000;
export const SOLO_LEADERBOARD_SIZE = 50;

// How a solo game must end to be saved: a sprint at its target, a highscore run when its time is
// up, a survival run by dying.
export const SOLO_FINISH: Readonly<Record<SoloMode, GameOutcome>> = {
  sprint: 'won',
  highscore: 'won',
  survival: 'lost',
};

// What a solo leaderboard ranks: a sprint's time (ms, lowest first), a highscore's points or the
// time a survival run reached on its levels (ms, highest first).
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

// Ties go to the earlier one.
export function isBetterResult(mode: SoloMode, result: number, than: number): boolean {
  return SOLO_RANKING[mode] === 'lowest' ? result < than : result > than;
}

// `national`: the asking player's country only. A player's own results have their own route.
export const LEADERBOARD_SCOPES = ['global', 'national'] as const;
export type LeaderboardScope = (typeof LEADERBOARD_SCOPES)[number];

// `variant`: the mode's default when left out. `season`: a `ModeSettings` id of that variant; the
// current one when left out.
export interface SoloSeasonQuery {
  variant?: Variant;
  season?: number;
}

export interface SoloLeaderboardQuery extends SoloSeasonQuery {
  scope: LeaderboardScope;
}

// A leaderboard: the games played with one version of a mode's settings
export interface Season {
  id: number;
  // ISO times; `until` is null for the current one.
  since: string;
  until: string | null;
}

// `settingsId`: the `ModeSettings` the game was played with, before its options. `duration`: when
// it ended in the browser; a survival run can die after its last input.
export interface GameSubmission extends SoloOptions {
  mode: SoloMode;
  settingsId: number;
  rulesVersion: number;
  seed: number;
  handling: HandlingSettings;
  inputs: PlayerInput[];
  duration: number;
}

// `result` and `previousBest`: as `soloResult` counts them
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
  mods: ModId[];
  headStart: number;
  playedAt: string;
  best: SoloBest | null;
}

export interface SoloLeaderboardEntry {
  rank: number;
  username: string;
  avatarUrl: string | null;
  // As `soloResult` counts it
  result: number;
  shotsPerSecond: number;
  mods: ModId[];
  headStart: number;
  achievedAt: string;
  // The game to watch at `/replays/:gameId`; null when it has no replay or is a guest's own
  replayGameId: string | null;
}

export interface SoloLeaderboard {
  entries: SoloLeaderboardEntry[];
  you: SoloLeaderboardEntry | null;
}
