import {
  FEATURE_LIMITS,
  FEATURE_STATUSES,
  type FeatureStatus,
  type FeatureStatusChange,
  type NewFeatureRequest,
} from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length, MaxLength } from 'class-validator';

export class NewFeatureRequestBody implements NewFeatureRequest {
  @IsString()
  @Length(FEATURE_LIMITS.title.min, FEATURE_LIMITS.title.max)
  title: string;

  @IsString()
  @MaxLength(FEATURE_LIMITS.description.max)
  description: string;
}

export class FeatureStatusChangeBody implements FeatureStatusChange {
  @ApiProperty({ enum: FEATURE_STATUSES })
  @IsIn(FEATURE_STATUSES)
  status: FeatureStatus;
}
