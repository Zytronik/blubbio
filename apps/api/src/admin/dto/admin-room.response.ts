import { ApiProperty } from '@nestjs/swagger';
import type { AdminRoom, RoomPlayer, RoomSeries, RoomSettings } from '@blubbio/shared';
import { HandlingSettingsResponse } from '../../settings/dto/settings.response';

class RoomSettingsResponse implements RoomSettings {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  firstTo: number;
}

class RoomPlayerResponse implements RoomPlayer {
  id: string;
  username: string;
  isGuest: boolean;
  connected: boolean;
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
  hostId: string;
  players: RoomPlayerResponse[];

  @ApiProperty({ enum: ['waiting', 'playing'] })
  status: AdminRoom['status'];

  ranked: boolean;

  @ApiProperty({ type: RoomSeriesResponse, nullable: true })
  series: RoomSeriesResponse | null;

  createdAt: string;

  @ApiProperty({ type: String, nullable: true })
  gameStartedAt: string | null;

  kicked: number;
}
