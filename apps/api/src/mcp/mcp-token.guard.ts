import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';
import { ApiBearerAuth, ApiNotFoundResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

function digest(text: string): Buffer {
  return createHash('sha256').update(text).digest();
}

@Injectable()
export class McpTokenGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env['MCP_TOKEN'] ?? '';
    if (expected === '') throw new NotFoundException('MCP is off on this server.');
    const sent = context.switchToHttp().getRequest<Request>().headers.authorization ?? '';
    if (!timingSafeEqual(digest(sent), digest(`Bearer ${expected}`))) {
      throw new UnauthorizedException('This MCP token is wrong.');
    }
    return true;
  }
}

export function McpAccess(): ReturnType<typeof applyDecorators> {
  return applyDecorators(
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Not the MCP token' }),
    ApiNotFoundResponse({ description: 'MCP is off: the server has no MCP_TOKEN' }),
    UseGuards(McpTokenGuard),
  );
}
