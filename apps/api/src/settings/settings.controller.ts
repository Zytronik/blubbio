import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { UserAuthGuard } from '../auth/jwt-auth.guard';
import { SettingsBody } from './dto/settings.body';
import { SettingsResponse } from './dto/settings.response';
import { SettingsService } from './settings.service';

/** Guests keep their settings in the browser. */
@ApiTags('settings')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@ApiForbiddenResponse({ description: 'Guests have no account' })
@UseGuards(UserAuthGuard)
@Controller('users/me/settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /** The player's settings; the defaults until they first save. */
  @Get()
  get(@CurrentUser() user: SessionUser): Promise<SettingsResponse> {
    return this.settings.get(user.id);
  }

  /** Replaces all of the player's settings. */
  @Put()
  @ApiBadRequestResponse({ description: 'Invalid settings' })
  save(@CurrentUser() user: SessionUser, @Body() body: SettingsBody): Promise<SettingsResponse> {
    return this.settings.save(user.id, body);
  }
}
