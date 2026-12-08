import { HttpException, Injectable } from '@nestjs/common';
import {
  APP_VERSION,
  JSON_RPC_ERRORS,
  type JsonRpcId,
  type JsonRpcResponse,
  MCP_PROTOCOL_VERSIONS,
  isOneOf,
  isRecord,
  parseJsonRpc,
} from '@blubbio/shared';
import { webUrl } from '../common/web-addresses';
import { McpTools } from './mcp.tools';

const INSTRUCTIONS =
  "Read-only tools for blubb.io, a multiplayer bubble shooter: its game settings and seasons, recorded games with their stats, the ranked ladder and what's being played now.";

function result(id: JsonRpcId | null, value: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result: value };
}

function failure(id: JsonRpcId | null, code: number, message: string): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function toolText(
  text: string,
  isError: boolean,
): { content: { type: 'text'; text: string }[]; isError: boolean } {
  return { content: [{ type: 'text', text }], isError };
}

@Injectable()
export class McpService {
  constructor(private readonly tools: McpTools) {}

  async answer(body: unknown): Promise<JsonRpcResponse | null> {
    const request = parseJsonRpc(body);
    if (!request)
      return failure(null, JSON_RPC_ERRORS.invalidRequest, 'Not a JSON-RPC 2.0 request.');
    const { id, method, params } = request;
    if (id === null) return null;
    switch (method) {
      case 'initialize': {
        const asked = params['protocolVersion'];
        return result(id, {
          protocolVersion: isOneOf(MCP_PROTOCOL_VERSIONS, asked) ? asked : MCP_PROTOCOL_VERSIONS[0],
          capabilities: { tools: {} },
          serverInfo: {
            name: 'blubbio',
            version: APP_VERSION,
            icons: [
              { src: `${webUrl()}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] },
              { src: `${webUrl()}/icon-128.png`, mimeType: 'image/png', sizes: ['128x128'] },
            ],
          },
          instructions: INSTRUCTIONS,
        });
      }
      case 'ping':
        return result(id, {});
      case 'tools/list':
        return result(id, { tools: this.tools.all.map(({ tool }) => tool) });
      case 'tools/call':
        return this.call(id, params);
      default:
        return failure(id, JSON_RPC_ERRORS.methodNotFound, `There's no method ${method}.`);
    }
  }

  private async call(id: JsonRpcId, params: Record<string, unknown>): Promise<JsonRpcResponse> {
    const { name, arguments: args = {} } = params;
    const found = this.tools.all.find(({ tool }) => tool.name === name);
    if (!found) {
      return failure(id, JSON_RPC_ERRORS.invalidParams, `There's no tool ${String(name)}.`);
    }
    if (!isRecord(args)) {
      return failure(id, JSON_RPC_ERRORS.invalidParams, 'The arguments are an object.');
    }
    try {
      return result(id, toolText(JSON.stringify(await found.call(args)), false));
    } catch (error) {
      if (error instanceof HttpException) return result(id, toolText(error.message, true));
      throw error;
    }
  }
}
