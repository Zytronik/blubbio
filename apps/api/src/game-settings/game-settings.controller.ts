import { Body, Controller, Get, Param, Put } from '@nestjs/common';
import { ApiBadRequestResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { AdminOnly, SignedIn } from '../auth/access.decorators';
import { CurrentUser } from '../auth/current-user.decorator';
import { GameModeParam, GameVariantParam } from './dto/game-mode.param';
import { GameSettingsUpdateBody } from './dto/game-settings-update.body';
import { ModeSettingsResponse } from './dto/game-settings.response';
import { GameSettingsService } from './game-settings.service';

@ApiTags('game-settings')
@Controller('game-settings')
export class GameSettingsController {
  constructor(private readonly settings: GameSettingsService) {}

  // The mode's first variant
  @Get(':mode')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown mode' })
  current(@Param() { mode }: GameModeParam): ModeSettingsResponse {
    return this.settings.currentFor(mode);
  }

  @Get(':mode/:variant')
  @SignedIn()
  @ApiBadRequestResponse({ description: 'Unknown mode, or a variant of another mode' })
  currentVariant(@Param() { mode, variant }: GameVariantParam): ModeSettingsResponse {
    return this.settings.currentFor(mode, variant);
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

  // A new version only when they differ from the current ones
  @Put(':mode/:variant')
  @ApiBadRequestResponse({
    description:
      'Unknown mode, a variant of another mode, settings out of their limits or unplayable',
  })
  save(
    @CurrentUser() admin: SessionUser,
    @Param() { mode, variant }: GameVariantParam,
    @Body() { settings }: GameSettingsUpdateBody,
  ): Promise<ModeSettingsResponse> {
    return this.settings.save(mode, variant, settings, admin.id);
  }
}
