import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse, ApiTags } from '@nestjs/swagger';
import { SignedIn } from '../auth/access.decorators';
import { ProfileRecordsResponse } from './dto/profile-records.response';
import { ProfileRecordsService } from './profile-records.service';

@ApiTags('profiles')
@SignedIn()
@Controller('profiles/:username/records')
export class ProfileRecordsController {
  constructor(private readonly records: ProfileRecordsService) {}

  @Get()
  @ApiNotFoundResponse({ description: 'No registered player with that name' })
  of(@Param('username') username: string): Promise<ProfileRecordsResponse> {
    return this.records.of(username);
  }
}
