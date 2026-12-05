import {
  SOLO_MODES,
  type ChannelStats,
  type Friend,
  type FriendsOverview,
  type NewsItem,
  type PlayerActivity,
  type PlayerCard,
  type SoloMode,
  type Variant,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { VARIANTS } from '../../game-settings/dto/game-mode.param';

export class ChannelStatsResponse implements ChannelStats {
  online: number;
  playing: number;
  registeredPlayers: number;
  gamesPlayed: number;
  playtimeMs: number;
}

export class NewsItemResponse implements NewsItem {
  id: number;
  username: string;

  @ApiProperty({ type: 'string', nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ enum: SOLO_MODES })
  mode: SoloMode;

  @ApiProperty({ enum: VARIANTS })
  variant: Variant;

  rank: number;
  result: number;
  at: string;
}

export class PlayerCardResponse implements PlayerCard {
  id: string;
  username: string;

  @ApiProperty({ type: 'string', nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ type: 'string', nullable: true, description: 'ISO country code' })
  country: string | null;
}

// `PlayerActivity` is a union; Swagger gets its fields side by side.
class PlayerActivityResponse {
  @ApiProperty({ enum: ['offline', 'menus', 'solo', 'room'] })
  kind: 'offline' | 'menus' | 'solo' | 'room';

  @ApiProperty({ enum: SOLO_MODES, required: false, description: 'kind solo' })
  mode?: SoloMode;

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    description: 'kind room: null in a private room',
  })
  roomId?: string | null;

  @ApiProperty({ required: false, description: 'kind room' })
  roomName?: string;

  @ApiProperty({ required: false, description: 'kind room: seated in the match on' })
  playing?: boolean;
}

export class FriendResponse extends PlayerCardResponse implements Friend {
  @ApiProperty({ type: PlayerActivityResponse })
  activity: PlayerActivity;
}

export class FriendsOverviewResponse implements FriendsOverview {
  friends: FriendResponse[];
  incoming: PlayerCardResponse[];
  outgoing: PlayerCardResponse[];
}
