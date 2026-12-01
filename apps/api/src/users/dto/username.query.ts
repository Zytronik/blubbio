import { IsUsername } from '../../common/validators';

export class UsernameQuery {
  /** 2–15 letters, digits, `_` or `-` */
  @IsUsername()
  username: string;
}
