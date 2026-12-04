import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { isAdmin, isRegistered, type SessionUser } from '@blubbio/shared';
import type { AuthenticatedRequest } from './auth-user';
import { TokenService } from './token.service';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;
    const user = token === null ? null : this.tokens.verifyAccessToken(token);
    if (!user) throw new UnauthorizedException();
    const refusal = this.refusal(user);
    if (refusal !== null) throw new ForbiddenException(refusal);
    request.authUser = user;
    return true;
  }

  protected refusal(_user: SessionUser): string | null {
    return null;
  }
}

@Injectable()
export class UserAuthGuard extends JwtAuthGuard {
  protected override refusal(user: SessionUser): string | null {
    return isRegistered(user) ? null : 'Only for registered players.';
  }
}

@Injectable()
export class AdminAuthGuard extends JwtAuthGuard {
  protected override refusal(user: SessionUser): string | null {
    return isAdmin(user) ? null : 'Only for admins.';
  }
}
