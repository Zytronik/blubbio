import {
  RANKS,
  type RankId,
  type RankStep,
  type RankedGame,
  type RankedLeaderboardEntry,
  type RankedStanding,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { PlayerCardResponse } from '../../users/dto/player-card.response';

export const RANK_IDS = RANKS.map((rank) => rank.id);

class RankStepResponse implements RankStep {
  @ApiProperty({ enum: RANK_IDS })
  rank: RankId;

  @ApiProperty({ description: 'The rating where the rank starts' })
  at: number;
}

export class RankedStandingResponse implements RankedStanding {
  rating: number;

  deviation: number;

  @ApiProperty({ description: 'Unsure rating: no rank of their own yet, nor a place' })
  unranked: boolean;

  @ApiProperty({ enum: RANK_IDS, description: 'Their rank, or the one they are probably at' })
  rank: RankId;

  @ApiProperty({ description: 'The rating where their rank starts' })
  rankAt: number;

  @ApiProperty({ type: RankStepResponse, nullable: true })
  previous: RankStepResponse | null;

  @ApiProperty({ type: RankStepResponse, nullable: true })
  next: RankStepResponse | null;

  @ApiProperty({ description: 'Ranked at least once; only then is an unranked rank shown' })
  wasRanked: boolean;

  @ApiProperty({ type: Number, nullable: true })
  globalPlace: number | null;

  @ApiProperty({ type: Number, nullable: true })
  nationalPlace: number | null;

  played: number;

  won: number;
}

export class RankedLeaderboardEntryResponse implements RankedLeaderboardEntry {
  place: number;

  player: PlayerCardResponse;

  rating: number;

  @ApiProperty({ enum: RANK_IDS })
  rank: RankId;

  played: number;

  won: number;
}

export class RankedGameResponse implements RankedGame {
  @ApiProperty({ description: 'The game to watch at /replays/:gameId' })
  gameId: string;

  @ApiProperty({ type: PlayerCardResponse, nullable: true })
  opponent: PlayerCardResponse | null;

  won: boolean;

  @ApiProperty({ type: [Number], description: "Round wins, the player's first" })
  score: [number, number];

  change: number;

  playedAt: string;
}
