import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { SignedIn } from '../auth/access.decorators';
import { ProfileGamesQueryParams } from './dto/profile-games.query';
import { GameReplayResponse, ProfileGamesPageResponse } from './dto/replay.response';
import { ReplaysService } from './replays.service';

@ApiTags('replays')
@SignedIn()
@Controller()
export class ReplaysController {
  constructor(private readonly replays: ReplaysService) {}

  @Get('profiles/:username/games')
  @ApiBadRequestResponse({
    description: 'Unknown mode, a season that is no id, or `before` is not a time',
  })
  @ApiNotFoundResponse({ description: 'No registered player with that name' })
  profileGames(
    @Param('username') username: string,
    @Query() query: ProfileGamesQueryParams,
  ): Promise<ProfileGamesPageResponse> {
    return this.replays.profileGames(username, query);
  }

  @Get('games/:id/replay')
  @ApiBadRequestResponse({ description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ description: 'No such game, or it was played before replays were kept' })
  gameReplay(@Param('id', new ParseUUIDPipe()) id: string): Promise<GameReplayResponse> {
    return this.replays.gameReplay(id);
  }
}
