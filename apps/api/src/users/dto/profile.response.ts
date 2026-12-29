import type { PublicProfile } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { RankedStandingResponse } from '../../ranked/dto/ranked.response';

export class ProfileResponse implements PublicProfile {
  username: string;

  isAdmin: boolean;

  avatarUrl: string | null;

  bannerUrl: string | null;

  joinedAt: string;

  @ApiProperty({ type: RankedStandingResponse, nullable: true })
  ranked: RankedStandingResponse | null;
}
