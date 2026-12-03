import type { ClearCounts, PlayStats } from '@blubbio/game';
import { GAME_MODES, type GameMode, type GameRecord, type SprintResult } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

export class ClearCountsResponse implements ClearCounts {
  three: number;
  four: number;
  /** Clears of 5 bubbles or more */
  fiveOrMore: number;
}

export class PlayStatsResponse implements PlayStats {
  shots: number;
  /** Bubbles cleared by matching colors */
  cleared: number;
  /** Bubbles that fell after being cut off */
  dropped: number;
  wallBounceClears: number;
  perfectClears: number;
  maxCombo: number;
  /** Garbage rows earned */
  attack: number;
  garbageReceived: number;
  /** Two decimals */
  shotsPerSecond: number;
  /** Every bounce off a wall, of every shot */
  wallBounces: number;
  /** Most bubbles cleared by one shot */
  largestClear: number;
  clears: ClearCountsResponse;
  /** Clears after a wall bounce */
  bounceClears: ClearCountsResponse;
  /** Shots per second through the game, one value per second */
  shotsPerSecondGraph: number[];
}

export class SprintResultResponse implements SprintResult {
  /** Ms */
  time: number;
  /** The best before this game, `null` for the first finished sprint */
  previousBest: number | null;
  /** Place on the leaderboard with the player's best time, 1 being first */
  rank: number;
}

export class GameRecordResponse implements GameRecord {
  id: string;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  @ApiProperty({ enum: ['won', 'lost'] })
  status: 'won' | 'lost';

  /** Ms from the countdown's end to the game's */
  duration: number;

  stats: PlayStatsResponse;

  /** ISO 8601 */
  playedAt: string;

  /** Won sprints only */
  sprint: SprintResultResponse | null;
}
