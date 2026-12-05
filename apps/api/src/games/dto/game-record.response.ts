import {
  GAME_OUTCOMES,
  MOD_IDS,
  type ClearCounts,
  type GameOutcome,
  type ModId,
  type PlayStats,
} from '@blubbio/game';
import { GAME_MODES, type GameMode, type GameRecord, type SoloBest } from '@blubbio/shared';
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

class SoloBestResponse implements SoloBest {
  @ApiProperty({
    description: "ms for a sprint, points for a highscore, the levels' time reached for survival",
  })
  result: number;

  @ApiProperty({ type: 'integer', nullable: true, description: 'The best before this game' })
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

  @ApiProperty({ enum: MOD_IDS, isArray: true })
  mods: ModId[];

  @ApiProperty({ description: 'Where on the levels the run started (ms); 0 from the start' })
  headStart: number;

  playedAt: string;

  @ApiProperty({ type: SoloBestResponse, nullable: true })
  best: SoloBestResponse | null;
}
