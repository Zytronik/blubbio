import { type PlayerSearchQuery, USERNAME_MAX_LENGTH } from '@blubbio/shared';
import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class PlayerSearchQueryParams implements PlayerSearchQuery {
  // Only spaces would be no query at all, and match everyone.
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, USERNAME_MAX_LENGTH)
  query: string;
}
