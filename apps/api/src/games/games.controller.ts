import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { UsersOnly } from '../auth/users-only.decorator';
import { GameSubmissionBody } from './dto/game-submission.body';
import { GameRecordResponse } from './dto/game-record.response';
import { GamesService } from './games.service';

@ApiTags('games')
@UsersOnly()
@Controller('games')
export class GamesController {
  constructor(private readonly games: GamesService) {}

  /**
   * Records a finished game. The API plays it again from its inputs with the mode's own settings,
   * so the stats and a sprint's time are its own count. A won sprint may set a new best.
   */
  @Post()
  @ApiBadRequestResponse({ description: "Invalid inputs, or a game that didn't end" })
  @ApiConflictResponse({ description: 'Played under other rules: the page needs a reload' })
  @ApiPayloadTooLargeResponse({ description: 'Over 1 MB' })
  submit(
    @CurrentUser() user: SessionUser,
    @Body() body: GameSubmissionBody,
  ): Promise<GameRecordResponse> {
    return this.games.submit(user.id, body);
  }
}
