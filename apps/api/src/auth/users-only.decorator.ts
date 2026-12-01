import { applyDecorators, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { UserAuthGuard } from './jwt-auth.guard';

/** Registered players only, documented in Swagger. On a controller or a route. */
export function UsersOnly(): ReturnType<typeof applyDecorators> {
  return applyDecorators(
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Not logged in' }),
    ApiForbiddenResponse({ description: 'Guests have no account' }),
    UseGuards(UserAuthGuard),
  );
}
