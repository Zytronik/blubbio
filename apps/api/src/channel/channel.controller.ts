import { Body, Controller, Delete, Get, Param, Post, Query } from '@nestjs/common';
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

  // The newest first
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

// Every change answers with the whole overview, as the channel shows it.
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

  // Asks them, or accepts their request.
  @Post()
  @ApiBadRequestResponse({ description: 'No username, or your own' })
  @ApiNotFoundResponse({ description: 'No such player' })
  @ApiConflictResponse({ description: 'Friends already' })
  async request(
    @CurrentUser() user: SessionUser,
    @Body() { username }: FriendRequestBody,
  ): Promise<FriendsOverviewResponse> {
    await this.friendships.request(user.id, username);
    return this.channel.friends(user.id);
  }

  // Ends a friendship, or takes back or turns down a request.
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
