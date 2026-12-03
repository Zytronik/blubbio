import type { UsernameAvailabilityQuery } from '@blubbio/shared';
import { IsUsername } from '../../common/validators';

export class UsernameQuery implements UsernameAvailabilityQuery {
  @IsUsername()
  username: string;
}
