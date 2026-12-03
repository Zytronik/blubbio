import type { AuthSession } from '@blubbio/shared';
import { SessionUserResponse } from './session-user.response';

export class AuthSessionResponse implements AuthSession {
  accessToken: string;

  user: SessionUserResponse;
}
