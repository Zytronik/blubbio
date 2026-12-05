import { type FriendRequest, USERNAME_MAX_LENGTH } from '@blubbio/shared';
import { IsString, Length } from 'class-validator';

export class FriendRequestBody implements FriendRequest {
  @IsString()
  @Length(1, USERNAME_MAX_LENGTH)
  username: string;
}
