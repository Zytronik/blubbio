import { type PlayerSearchQuery, USERNAME_MAX_LENGTH } from '@blubbio/shared';
import { IsString, Length } from 'class-validator';

export class PlayerSearchQueryParams implements PlayerSearchQuery {
  @IsString()
  @Length(1, USERNAME_MAX_LENGTH)
  query: string;
}
