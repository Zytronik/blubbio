import { ApiProperty } from '@nestjs/swagger';
import type { AdminRoom, RoomPlayer, RoomSettings } from '@blubbio/shared';
import { HandlingSettingsResponse } from '../../settings/dto/settings.response';

class RoomSettingsResponse implements RoomSettings {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
}

class RoomPlayerResponse implements RoomPlayer {
  id: string;
  username: string;
  isGuest: boolean;
  connected: boolean;
  handling: HandlingSettingsResponse;
}

export class AdminRoomResponse implements AdminRoom {
  id: string;
  settings: RoomSettingsResponse;
  hostId: string;
  players: RoomPlayerResponse[];

  @ApiProperty({ enum: ['waiting', 'playing'] })
  status: AdminRoom['status'];

  createdAt: string;

  @ApiProperty({ type: String, nullable: true })
  gameStartedAt: string | null;

  kicked: number;
}
