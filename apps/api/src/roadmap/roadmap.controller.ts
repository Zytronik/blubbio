import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { AdminOnly, SignedIn, UsersOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { FeatureStatusChangeBody, NewFeatureRequestBody } from './dto/roadmap.body';
import { FeatureRequestResponse } from './dto/roadmap.response';
import { RoadmapService } from './roadmap.service';

@ApiTags('roadmap')
@Controller('roadmap')
export class RoadmapController {
  constructor(private readonly roadmap: RoadmapService) {}

  @Get()
  @SignedIn()
  all(@CurrentUser() user: SessionUser): Promise<FeatureRequestResponse[]> {
    return this.roadmap.all(user);
  }

  @Post()
  @UsersOnly()
  @ApiBadRequestResponse({ description: 'No title, or one too short or too long' })
  post(
    @CurrentUser() user: SessionUser,
    @Body() body: NewFeatureRequestBody,
  ): Promise<FeatureRequestResponse> {
    return this.roadmap.post(user, body);
  }

  @Put(':id/vote')
  @UsersOnly()
  @ApiBadRequestResponse({ description: 'The id is no number' })
  @ApiNotFoundResponse({ description: 'No such request' })
  vote(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FeatureRequestResponse> {
    return this.roadmap.vote(user, id, true);
  }

  @Delete(':id/vote')
  @UsersOnly()
  @ApiBadRequestResponse({ description: 'The id is no number' })
  @ApiNotFoundResponse({ description: 'No such request' })
  unvote(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FeatureRequestResponse> {
    return this.roadmap.vote(user, id, false);
  }
}

@ApiTags('admin')
@Controller('admin/roadmap')
@AdminOnly()
export class AdminRoadmapController {
  constructor(private readonly roadmap: RoadmapService) {}

  @Put(':id/status')
  @ApiBadRequestResponse({ description: 'Not a status, or the id is no number' })
  @ApiNotFoundResponse({ description: 'No such request' })
  setStatus(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() { status }: FeatureStatusChangeBody,
  ): Promise<FeatureRequestResponse> {
    return this.roadmap.setStatus(user, id, status);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiBadRequestResponse({ description: 'The id is no number' })
  @ApiNotFoundResponse({ description: 'No such request' })
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.roadmap.remove(id);
  }
}
