import {
  FRIEND_NOTICE_KINDS,
  SOLO_MODES,
  type ChannelStats,
  type Friend,
  type FriendsOverview,
  type NewsItem,
  type Notice,
  type NoticesOverview,
  type PlayerActivity,
  type SoloMode,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { PlayerCardResponse } from '../../users/dto/player-card.response';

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

  rank: number;
  result: number;
  at: string;
}

class PlayerActivityResponse {
  @ApiProperty({ enum: ['offline', 'menus', 'solo', 'room'] })
  kind: 'offline' | 'menus' | 'solo' | 'room';

  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    description:
      'kind offline: when they were last online (ISO time); null if not since it was kept',
  })
  lastOnline?: string | null;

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

class FriendResponse extends PlayerCardResponse implements Friend {
  @ApiProperty({ type: PlayerActivityResponse })
  activity: PlayerActivity;
}

export class FriendsOverviewResponse implements FriendsOverview {
  friends: FriendResponse[];
  incoming: PlayerCardResponse[];
  outgoing: PlayerCardResponse[];
}

class NoticeResponse {
  @ApiProperty({ enum: [...FRIEND_NOTICE_KINDS, 'message'] })
  kind: Notice['kind'];

  at: string;

  @ApiProperty({ required: false, description: 'kind friend:*' })
  player?: PlayerCardResponse;

  @ApiProperty({ required: false, description: 'kind message' })
  id?: number;

  @ApiProperty({ required: false, description: 'kind message, from an admin' })
  title?: string;

  @ApiProperty({ required: false, description: 'kind message, from an admin' })
  text?: string;
}

export class NoticesOverviewResponse implements NoticesOverview {
  @ApiProperty({ type: [NoticeResponse] })
  notices: Notice[];

  @ApiProperty({ description: 'When the player last looked; later notices are unread' })
  readAt: string;
}
