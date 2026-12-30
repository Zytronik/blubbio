import type {
  DatedValue,
  PlayTotals,
  ProfileRun,
  ProfileStats,
  RankedStats,
  SoloMode,
  SoloStats,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { RankedStandingResponse } from '../../ranked/dto/ranked.response';
import { PlayStatsResponse } from './game-record.response';
import { ProfileBestResponse } from './profile-records.response';

class PlayTotalsResponse implements PlayTotals {
  games: number;
  @ApiProperty({ description: 'The length of every saved game, in ms' })
  playtimeMs: number;
  shots: number;
  @ApiProperty({ description: 'Popped and dropped bubbles' })
  cleared: number;
  wallBounces: number;
  perfectClears: number;
  @ApiProperty({ description: 'The longest of any game' })
  maxCombo: number;
  @ApiProperty({ description: 'The most bubbles one shot cleared' })
  largestClear: number;
  attack: number;
}

class ProfileRunResponse extends ProfileBestResponse implements ProfileRun {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The country of the national place, from where the run was played',
  })
  country: string | null;
  @ApiProperty({ description: 'How many players have a run in this season' })
  players: number;
  @ApiProperty({ type: Number, nullable: true, description: 'How many of them in that country' })
  nationalPlayers: number | null;
  @ApiProperty({ description: 'Of this run alone' })
  stats: PlayStatsResponse;
  achievedAt: string;
  @ApiProperty({ type: String, nullable: true, description: 'Null when no replay was kept' })
  replayGameId: string | null;
}

class DatedValueResponse implements DatedValue {
  at: string;
  value: number;
}

export class SoloStatsResponse implements SoloStats {
  @ApiProperty({ description: 'The season these are of' })
  season: number;
  @ApiProperty({ description: "Of the season's finished runs" })
  totals: PlayTotalsResponse;
  @ApiProperty({ type: ProfileRunResponse, nullable: true })
  best: ProfileRunResponse | null;
  @ApiProperty({ type: Number, nullable: true, description: 'The average result' })
  average: number | null;
  @ApiProperty({
    type: [DatedValueResponse],
    description: 'Each result that beat all before it in the season, oldest first',
  })
  records: DatedValueResponse[];
}

class SoloStatsByModeResponse implements Record<SoloMode, SoloStats> {
  sprint: SoloStatsResponse;
  highscore: SoloStatsResponse;
  survival: SoloStatsResponse;
}

class RankedStatsResponse implements RankedStats {
  @ApiProperty({
    type: RankedStandingResponse,
    nullable: true,
    description: 'The standing now; null before the first match',
  })
  standing: RankedStandingResponse | null;
  totals: PlayTotalsResponse;
  @ApiProperty({ description: 'How many players have a rank' })
  players: number;
  @ApiProperty({ type: Number, nullable: true, description: "How many in the player's country" })
  nationalPlayers: number | null;
  @ApiProperty({
    type: [DatedValueResponse],
    description:
      'The rating after each of the last 500 matches, oldest first, ending with the rating now',
  })
  ratings: DatedValueResponse[];
  @ApiProperty({
    type: [DatedValueResponse],
    description:
      'The global place each time it changed since the first rank, worked out from the rating changes of every match; empty without a rank now',
  })
  places: DatedValueResponse[];
  @ApiProperty({ type: Number, nullable: true })
  highest: number | null;
  @ApiProperty({ type: Number, nullable: true, description: 'The rating of the best player' })
  leader: number | null;
  @ApiProperty({ description: 'Matches won in a row; below zero when lost in a row' })
  streak: number;
}

export class ProfileStatsResponse implements ProfileStats {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'ISO 3166-1 alpha-2, from where the player first signed in; null when unknown',
  })
  country: string | null;
  @ApiProperty({ description: 'Of every game, in rooms too' })
  totals: PlayTotalsResponse;
  @ApiProperty({ description: 'In the current seasons' })
  solo: SoloStatsByModeResponse;
  ranked: RankedStatsResponse;
}
