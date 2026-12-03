import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ProfileResponse } from './dto/profile.response';
import { UsersService } from './users.service';

@ApiTags('profiles')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Not logged in' })
@UseGuards(JwtAuthGuard)
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly users: UsersService) {}

  @Get(':username')
  @ApiNotFoundResponse({ description: 'No registered player with that name' })
  profile(@Param('username') username: string): Promise<ProfileResponse> {
    return this.users.profile(username);
  }
}
