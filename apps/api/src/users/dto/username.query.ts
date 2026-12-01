import type { UsernameAvailabilityQuery } from '@blubbio/shared';
import { IsUsername } from '../../common/validators';

export class UsernameQuery implements UsernameAvailabilityQuery {
  /** 2–15 letters, digits, `_` or `-` */
  @IsUsername()
  username: string;
}
