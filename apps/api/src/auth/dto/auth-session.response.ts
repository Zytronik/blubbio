import type { AuthSession } from '@blubbio/shared';
import { SessionUserResponse } from './session-user.response';

export class AuthSessionResponse implements AuthSession {
  /** JWT: 15 minutes for users, 12 hours for guests. Send as `Authorization: Bearer <token>`. */
  accessToken: string;

  user: SessionUserResponse;
}
