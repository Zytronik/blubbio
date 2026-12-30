import {
  GAME_MODES,
  GAME_RESULTS,
  type GameMode,
  type GameReplay,
  type GameResult,
  type ProfileGame,
  type ProfileGamesPage,
  type ReplayPlayer,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { PlayStatsResponse } from './game-record.response';

class ReplayPlayerResponse implements ReplayPlayer {
  username: string;
  registered: boolean;
}

class ProfileGameResponse implements ProfileGame {
  id: string;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  @ApiProperty({ enum: GAME_RESULTS, description: '`ended`: the host ended the match' })
  status: GameResult;

  @ApiProperty({ description: 'Of every round together, in ms' })
  duration: number;

  stats: PlayStatsResponse;

  @ApiProperty({ description: 'Where on the levels a survival run started (ms); 0 for the others' })
  headStart: number;

  playedAt: string;

  opponents: ReplayPlayerResponse[];

  @ApiProperty({
    type: [Number],
    description: "Rounds won: the player's own first, then the opponents'",
  })
  score: number[];

  @ApiProperty({ type: Number, nullable: true, description: 'Null unless a ranked match' })
  ratingChange: number | null;

  hasReplay: boolean;
}

export class ProfileGamesPageResponse implements ProfileGamesPage {
  games: ProfileGameResponse[];

  hasMore: boolean;
}

export class GameReplayResponse implements GameReplay {
  @ApiProperty({ description: 'The .bbr file in base64, with every round of the match' })
  file: string;

  @ApiProperty({ description: 'The seat of the player whose game this is' })
  seat: number;
}
