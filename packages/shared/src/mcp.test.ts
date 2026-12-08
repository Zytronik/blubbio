import { describe, expect, it } from 'vitest';
import { parseJsonRpc } from './mcp';

describe('parseJsonRpc', () => {
  it('reads a request, and a notification as one without an id', () => {
    expect(parseJsonRpc({ jsonrpc: '2.0', id: 3, method: 'tools/list' })).toEqual({
      ok: true,
      value: { id: 3, method: 'tools/list', params: {} },
    });
    expect(parseJsonRpc({ jsonrpc: '2.0', method: 'notifications/initialized' })).toEqual({
      ok: true,
      value: { id: null, method: 'notifications/initialized', params: {} },
    });
  });

  it('refuses what is not a JSON-RPC 2.0 request', () => {
    expect(parseJsonRpc([{ jsonrpc: '2.0', id: 1, method: 'ping' }])).toMatchObject({ ok: false });
    expect(parseJsonRpc({ id: 1, method: 'ping' })).toMatchObject({ ok: false });
    expect(parseJsonRpc({ jsonrpc: '2.0', id: {}, method: 'ping' })).toMatchObject({ ok: false });
    expect(parseJsonRpc({ jsonrpc: '2.0', id: 1, method: 'ping', params: [1] })).toMatchObject({
      ok: false,
    });
  });
});
