import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { SignedIn, UsersOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { FriendshipsService } from '../friends/friendships.service';
import { ChannelService } from './channel.service';
import {
  ChannelStatsResponse,
  FriendsOverviewResponse,
  NewsItemResponse,
  NoticesOverviewResponse,
} from './dto/channel.response';
import { PlayerCardResponse } from '../users/dto/player-card.response';
import { FriendRequestBody } from './dto/friend-request.body';
import { PlayerSearchQueryParams } from './dto/player-search.query';

@ApiTags('channel')
@Controller('channel')
@SignedIn()
export class ChannelController {
  constructor(private readonly channel: ChannelService) {}

  @Get('stats')
  stats(): Promise<ChannelStatsResponse> {
    return this.channel.stats();
  }

  @Get('news')
  news(): Promise<NewsItemResponse[]> {
    return this.channel.latestNews();
  }
}

@ApiTags('channel')
@Controller('players')
@SignedIn()
export class PlayersController {
  constructor(private readonly channel: ChannelService) {}

  @Get('search')
  @ApiBadRequestResponse({ description: 'No query, or longer than a username' })
  search(@Query() { query }: PlayerSearchQueryParams): Promise<PlayerCardResponse[]> {
    return this.channel.search(query);
  }
}

@ApiTags('channel')
@Controller('friends')
@UsersOnly()
export class FriendsController {
  constructor(
    private readonly channel: ChannelService,
    private readonly friendships: FriendshipsService,
  ) {}

  @Get()
  overview(@CurrentUser() user: SessionUser): Promise<FriendsOverviewResponse> {
    return this.channel.friends(user.id);
  }

  @Post()
  @ApiBadRequestResponse({ description: 'No username, or your own' })
  @ApiNotFoundResponse({ description: 'No such player' })
  @ApiConflictResponse({ description: 'Friends already' })
  request(
    @CurrentUser() user: SessionUser,
    @Body() { username }: FriendRequestBody,
  ): Promise<FriendsOverviewResponse> {
    return this.channel.befriend(user, username);
  }

  @Delete(':username')
  @ApiNotFoundResponse({ description: 'No such player, or no friendship or request with them' })
  async remove(
    @CurrentUser() user: SessionUser,
    @Param('username') username: string,
  ): Promise<FriendsOverviewResponse> {
    await this.friendships.remove(user.id, username);
    return this.channel.friends(user.id);
  }
}

@ApiTags('channel')
@Controller('notifications')
@UsersOnly()
export class NotificationsController {
  constructor(private readonly channel: ChannelService) {}

  @Get()
  overview(@CurrentUser() user: SessionUser): Promise<NoticesOverviewResponse> {
    return this.channel.notices(user.id);
  }

  @Post('read')
  @HttpCode(204)
  read(@CurrentUser() user: SessionUser): Promise<void> {
    return this.channel.readNotices(user.id);
  }
}
