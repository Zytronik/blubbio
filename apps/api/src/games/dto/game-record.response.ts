import { GAME_OUTCOMES, type ClearCounts, type GameOutcome, type PlayStats } from '@blubbio/game';
import { GAME_MODES, type GameMode, type GameRecord, type SprintResult } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

class ClearCountsResponse implements ClearCounts {
  three: number;
  four: number;
  fiveOrMore: number;
}

export class PlayStatsResponse implements PlayStats {
  shots: number;
  cleared: number;
  dropped: number;
  wallBounceClears: number;
  perfectClears: number;
  maxCombo: number;
  attack: number;
  garbageReceived: number;
  shotsPerSecond: number;
  wallBounces: number;
  largestClear: number;
  clears: ClearCountsResponse;
  bounceClears: ClearCountsResponse;
  score: number;

  @ApiProperty({ description: 'The highest level reached, from 1' })
  level: number;
}

class SprintResultResponse implements SprintResult {
  time: number;
  previousBest: number | null;
  rank: number;
}

export class GameRecordResponse implements GameRecord {
  id: string;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  @ApiProperty({ enum: GAME_OUTCOMES })
  status: GameOutcome;

  duration: number;

  stats: PlayStatsResponse;

  playedAt: string;

  sprint: SprintResultResponse | null;
}
