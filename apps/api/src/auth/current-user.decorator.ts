import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { SessionUser } from '@blubbio/shared';
import type { AuthenticatedRequest } from './auth-user';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().authUser,
);
