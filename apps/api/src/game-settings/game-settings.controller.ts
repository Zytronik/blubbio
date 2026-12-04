import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { AdminOnly, SignedIn } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { GameConfigBody } from './dto/game-config.body';
import { GameModeParam } from './dto/game-mode.param';
import { AdminGameConfigResponse, ModeSettingsResponse } from './dto/game-settings.response';
import { GameSettingsService } from './game-settings.service';

@ApiTags('game-settings')
@Controller('game-settings')
export class GameSettingsController {
  constructor(private readonly settings: GameSettingsService) {}

  @Get(':mode')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown mode' })
  current(@Param() { mode }: GameModeParam): ModeSettingsResponse {
    return this.settings.currentFor(mode);
  }
}

@ApiTags('admin')
@Controller('admin/game-settings')
@AdminOnly()
export class AdminGameSettingsController {
  constructor(private readonly settings: GameSettingsService) {}

  @Get()
  config(): AdminGameConfigResponse {
    return this.settings.admin();
  }

  @Put()
  @ApiBadRequestResponse({ description: 'Settings out of their limits, or a mode unplayable' })
  save(
    @CurrentUser() admin: SessionUser,
    @Body() body: GameConfigBody,
  ): Promise<AdminGameConfigResponse> {
    return this.settings.save({ general: body.general, modes: body.modes }, admin.id);
  }
}
