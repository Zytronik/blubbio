import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { SessionUser } from '@blubbio/shared';
import type { AuthenticatedRequest } from './auth-user';

/** Only on routes guarded by `JwtAuthGuard` or `UserAuthGuard` */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().authUser,
);
