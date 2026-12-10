import { FEATURE_STATUSES, type FeatureRequest, type FeatureStatus } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

export class FeatureRequestResponse implements FeatureRequest {
  id: number;

  title: string;

  description: string;

  @ApiProperty({ description: 'Username of whoever posted it' })
  author: string;

  createdAt: string;

  @ApiProperty({ enum: FEATURE_STATUSES })
  status: FeatureStatus;

  @ApiProperty({ type: String, nullable: true, description: 'The version it shipped in' })
  shippedIn: string | null;

  votes: number;

  @ApiProperty({ description: 'Whether you voted for it' })
  voted: boolean;
}
