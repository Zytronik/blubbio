import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Res,
} from '@nestjs/common';
import { ApiAcceptedResponse, ApiBody, ApiOkResponse, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { JsonRpcResponse } from '@blubbio/shared';
import type { Response } from 'express';
import { McpAccess } from './mcp-access.guard';
import { McpService } from './mcp.service';

@ApiTags('mcp')
@Controller('mcp')
@McpAccess()
export class McpController {
  constructor(private readonly mcp: McpService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiBody({
    description:
      'One JSON-RPC 2.0 message of the Model Context Protocol: initialize, ping, tools/list or tools/call.',
    schema: { type: 'object' },
  })
  @ApiOkResponse({ description: 'The JSON-RPC answer, a result or an error' })
  @ApiAcceptedResponse({ description: 'A notification, which gets no answer' })
  async message(
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<JsonRpcResponse | undefined> {
    const answer = await this.mcp.answer(body);
    if (answer === null) response.status(HttpStatus.ACCEPTED);
    return answer ?? undefined;
  }

  @Get()
  @ApiResponse({ status: HttpStatus.METHOD_NOT_ALLOWED, description: 'There is no event stream' })
  stream(): never {
    throw new HttpException(
      'This MCP server has no event stream: send each request by POST.',
      HttpStatus.METHOD_NOT_ALLOWED,
    );
  }
}
