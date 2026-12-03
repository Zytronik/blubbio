import type { ClearCounts, PlayStats } from '@blubbio/game';
import { GAME_MODES, type GameMode, type GameRecord, type SprintResult } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

export class ClearCountsResponse implements ClearCounts {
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
}

export class SprintResultResponse implements SprintResult {
  time: number;
  previousBest: number | null;
  rank: number;
}

export class GameRecordResponse implements GameRecord {
  id: string;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  @ApiProperty({ enum: ['won', 'lost'] })
  status: 'won' | 'lost';

  duration: number;

  stats: PlayStatsResponse;

  playedAt: string;

  sprint: SprintResultResponse | null;
}
