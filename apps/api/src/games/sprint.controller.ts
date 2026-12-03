import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { SignedIn } from '../auth/signed-in.decorator';
import { SprintLeaderboardResponse } from './dto/sprint-leaderboard.response';
import { SprintBestsService } from './sprint-bests.service';

@ApiTags('sprint')
@SignedIn()
@Controller('sprint')
export class SprintController {
  constructor(private readonly sprintBests: SprintBestsService) {}

  @Get('leaderboard')
  leaderboard(@CurrentUser() user: SessionUser): Promise<SprintLeaderboardResponse> {
    return this.sprintBests.leaderboard(user);
  }
}
