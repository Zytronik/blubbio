import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { SignedIn } from '../auth/signed-in.decorator';
import { ProfileResponse } from './dto/profile.response';
import { UsersService } from './users.service';

@ApiTags('profiles')
@SignedIn()
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly users: UsersService) {}

  @Get(':username')
  @ApiNotFoundResponse({ description: 'No registered player with that name' })
  profile(@Param('username') username: string): Promise<ProfileResponse> {
    return this.users.profile(username);
  }
}
