import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import type { SessionUser } from '@blubbio/shared';
import { CurrentUser } from '../auth/current-user.decorator';
import { UsersOnly } from '../auth/access.decorators';
import { SettingsBody } from './dto/settings.body';
import { SettingsResponse } from './dto/settings.response';
import { SettingsService } from './settings.service';

@ApiTags('settings')
@UsersOnly()
@Controller('users/me/settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  get(@CurrentUser() user: SessionUser): Promise<SettingsResponse> {
    return this.settings.get(user.id);
  }

  @Put()
  @ApiNotFoundResponse({ description: 'The account was deleted' })
  @ApiBadRequestResponse({ description: 'Invalid settings' })
  save(@CurrentUser() user: SessionUser, @Body() body: SettingsBody): Promise<SettingsResponse> {
    return this.settings.save(user.id, body);
  }
}
