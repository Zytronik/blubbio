import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { corsOrigins } from '../common/web-addresses';

function digest(text: string): Buffer {
  return createHash('sha256').update(text).digest();
}

@Injectable()
export class McpAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const expected = process.env['MCP_TOKEN'] ?? '';
    if (expected === '') throw new NotFoundException('MCP is off on this server.');
    const { origin, authorization: sent = '' } = context
      .switchToHttp()
      .getRequest<Request>().headers;
    if (origin !== undefined && !corsOrigins().includes(origin)) {
      throw new ForbiddenException('This MCP server takes no requests from this site.');
    }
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
    ApiForbiddenResponse({ description: 'Sent from a web page that is not the game' }),
    ApiNotFoundResponse({ description: 'MCP is off: the server has no MCP_TOKEN' }),
    UseGuards(McpAccessGuard),
  );
}
