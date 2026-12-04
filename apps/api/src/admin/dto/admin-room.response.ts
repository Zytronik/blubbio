import { ApiProperty } from '@nestjs/swagger';
import type { AdminRoom, RoomPlayer, RoomSettings } from '@blubbio/shared';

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
}

export class AdminRoomResponse implements AdminRoom {
  id: string;
  settings: RoomSettingsResponse;
  hostId: string;
  players: RoomPlayerResponse[];

  @ApiProperty({ enum: ['waiting', 'playing'] })
  status: AdminRoom['status'];

  @ApiProperty({ type: Number, nullable: true })
  seed: number | null;

  createdAt: string;

  @ApiProperty({ type: String, nullable: true })
  gameStartedAt: string | null;

  kicked: number;
}
