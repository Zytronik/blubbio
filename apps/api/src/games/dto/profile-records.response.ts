import type { ProfileBest, ProfileRecords, SoloMode } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

export class ProfileBestResponse implements ProfileBest {
  @ApiProperty({
    description: "ms for a sprint, points for a highscore, the levels' time reached for survival",
  })
  result: number;
  @ApiProperty()
  globalPlace: number;
  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'Null when the country of the run is unknown',
  })
  nationalPlace: number | null;
}

class ProfileBestsResponse implements Record<SoloMode, ProfileBest | null> {
  @ApiProperty({ type: ProfileBestResponse, nullable: true })
  sprint: ProfileBestResponse | null;
  @ApiProperty({ type: ProfileBestResponse, nullable: true })
  highscore: ProfileBestResponse | null;
  @ApiProperty({ type: ProfileBestResponse, nullable: true })
  survival: ProfileBestResponse | null;
}

export class ProfileRecordsResponse implements ProfileRecords {
  @ApiProperty({
    type: ProfileBestsResponse,
    description: "The best run of each mode's current season; null without one",
  })
  bests: ProfileBestsResponse;
  @ApiProperty({ description: 'The length of every saved game, of all modes and seasons' })
  playtimeMs: number;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'ISO 3166-1 alpha-2, from where the player first signed in; null when unknown',
  })
  country: string | null;
}
