import { GAME_OUTCOMES, type GameOutcome } from '@blubbio/game';
import {
  GAME_MODES,
  type GameMode,
  type GameReplay,
  type ProfileGame,
  type ProfileGamesPage,
  type ReplayPlayer,
  type ReplaySeriesGame,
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

  @ApiProperty({ enum: GAME_OUTCOMES })
  status: GameOutcome;

  duration: number;

  stats: PlayStatsResponse;

  playedAt: string;

  opponents: ReplayPlayerResponse[];

  hasReplay: boolean;
}

export class ProfileGamesPageResponse implements ProfileGamesPage {
  games: ProfileGameResponse[];

  hasMore: boolean;
}

class ReplaySeriesGameResponse implements ReplaySeriesGame {
  id: string;

  @ApiProperty({ description: 'From 1' })
  round: number;

  @ApiProperty({ enum: GAME_OUTCOMES })
  status: GameOutcome;
}

export class GameReplayResponse implements GameReplay {
  @ApiProperty({ description: 'The .bbr file in base64' })
  file: string;

  @ApiProperty({ description: 'The seat of the player whose game this is' })
  seat: number;

  @ApiProperty({ type: [ReplaySeriesGameResponse], description: "The match's rounds, in order" })
  series: ReplaySeriesGameResponse[];
}
