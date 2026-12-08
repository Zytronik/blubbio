import { ApiProperty } from '@nestjs/swagger';
import {
  type AdminRoom,
  LOBBY_MODES,
  type LobbyMode,
  type RoomGame,
  type RoomPlayer,
  type RoomSeries,
  type RoomSettings,
} from '@blubbio/shared';
import { GameSettingsResponse } from '../../game-settings/dto/game-settings.response';
import { HandlingSettingsResponse } from '../../settings/dto/settings.response';

class RoomSettingsResponse implements RoomSettings {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  firstTo: number;
}

class RoomGameResponse implements RoomGame {
  @ApiProperty({ enum: LOBBY_MODES })
  mode: LobbyMode;

  settings: GameSettingsResponse;
}

class RoomPlayerResponse implements RoomPlayer {
  id: string;
  username: string;
  isGuest: boolean;
  connected: boolean;
  @ApiProperty({ type: Number, nullable: true, description: 'Server time (ms) to be back by' })
  reconnectBy: number | null;
  handling: HandlingSettingsResponse;
  playing: boolean;
  ready: boolean;
}

class RoomSeriesResponse implements RoomSeries {
  playerIds: string[];
  wins: number[];
  round: number;
}

export class AdminRoomResponse implements AdminRoom {
  id: string;
  settings: RoomSettingsResponse;
  game: RoomGameResponse;
  hostId: string;
  players: RoomPlayerResponse[];

  @ApiProperty({ enum: ['waiting', 'playing'] })
  status: AdminRoom['status'];

  ranked: boolean;

  @ApiProperty({ type: Number, nullable: true, description: "A ranked room's season" })
  season: number | null;

  @ApiProperty({ type: RoomSeriesResponse, nullable: true })
  series: RoomSeriesResponse | null;

  createdAt: string;

  @ApiProperty({ type: String, nullable: true })
  gameStartedAt: string | null;

  kicked: number;
}
