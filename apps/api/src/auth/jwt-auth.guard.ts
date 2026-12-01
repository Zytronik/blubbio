import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { SessionUser } from '@blubbio/shared';
import type { AuthenticatedRequest } from './auth-user';
import { TokenService } from './token.service';

/** Any session: a user or a guest. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
    const user = token === null ? null : this.tokens.verifyAccessToken(token);
    if (!user) throw new UnauthorizedException();
    this.check(user);
    request.authUser = user;
    return true;
  }

  /** Throws when the user may not pass; every session may here. */
  protected check(_user: SessionUser): void {
    // Users and guests alike.
  }
}

/** Only registered users: guests get a 403. */
@Injectable()
export class UserAuthGuard extends JwtAuthGuard {
  protected override check(user: SessionUser): void {
    if (user.role !== 'user') throw new ForbiddenException('Only for registered players.');
  }
}
