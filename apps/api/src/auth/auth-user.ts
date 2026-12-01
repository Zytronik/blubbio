import type { SessionUser } from '@blubbio/shared';
import type { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  authUser: SessionUser;
}
