import { Controller, Get, Query, UseGuards } from '@nestjs/common';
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
import { AccountResponse } from './dto/account.response';
import { UsernameAvailabilityResponse } from './dto/username-availability.response';
import { UsernameQuery } from './dto/username.query';
import { UsersService } from './users.service';

@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  /** Whether a username can still be registered: the welcome screen asks before login or sign-up. */
  @Get('username-available')
  @ApiBadRequestResponse({ description: 'Not a valid username' })
  usernameAvailable(@Query() query: UsernameQuery): Promise<UsernameAvailabilityResponse> {
    return this.users.usernameAvailability(query.username);
  }

  /** The logged-in player's account. Not for guests. */
  @Get('me')
  @ApiBearerAuth()
  @ApiUnauthorizedResponse({ description: 'Not logged in' })
  @ApiForbiddenResponse({ description: 'Guests have no account' })
  @UseGuards(UserAuthGuard)
  me(@CurrentUser() user: SessionUser): Promise<AccountResponse> {
    return this.users.account(user.id);
  }
}
