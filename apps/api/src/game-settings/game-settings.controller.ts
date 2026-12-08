import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { AdminOnly } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { GameModeParam } from './dto/game-mode.param';
import { GameSettingsUpdateBody } from './dto/game-settings-update.body';
import { ModeSettingsResponse } from './dto/game-settings.response';
import { GameSettingsService } from './game-settings.service';

@ApiTags('game-settings')
@Controller('game-settings')
export class GameSettingsController {
  constructor(private readonly settings: GameSettingsService) {}

  @Get(':mode')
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
  all(): ModeSettingsResponse[] {
    return this.settings.all();
  }

  @Put('global')
  @ApiConflictResponse({ description: 'A mode was saved since these settings were loaded' })
  @ApiBadRequestResponse({ description: 'Settings out of their limits, or unplayable in a mode' })
  saveGlobal(
    @CurrentUser() admin: SessionUser,
    @Body() update: GameSettingsUpdateBody,
  ): Promise<ModeSettingsResponse[]> {
    return this.settings.saveGlobal(update, admin.id);
  }

  @Put(':mode')
  @ApiConflictResponse({ description: 'The mode was saved since these settings were loaded' })
  @ApiBadRequestResponse({
    description: 'Unknown mode, settings out of their limits or unplayable',
  })
  save(
    @CurrentUser() admin: SessionUser,
    @Param() { mode }: GameModeParam,
    @Body() update: GameSettingsUpdateBody,
  ): Promise<ModeSettingsResponse> {
    return this.settings.save(mode, update, admin.id);
  }
}
