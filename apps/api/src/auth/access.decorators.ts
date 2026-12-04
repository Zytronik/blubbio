import { applyDecorators, type CanActivate, type Type, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AdminAuthGuard, JwtAuthGuard, UserAuthGuard } from './jwt-auth.guard';

type AccessDecorator = ReturnType<typeof applyDecorators>;

function access(guard: Type<CanActivate>, forbidden: string | null): AccessDecorator {
  return applyDecorators(
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Not logged in' }),
    ...(forbidden === null ? [] : [ApiForbiddenResponse({ description: forbidden })]),
    UseGuards(guard),
  );
}

export function SignedIn(): AccessDecorator {
  return access(JwtAuthGuard, null);
}

export function UsersOnly(): AccessDecorator {
  return access(UserAuthGuard, 'Guests have no account');
}

export function AdminOnly(): AccessDecorator {
  return access(AdminAuthGuard, 'Not an admin');
}
