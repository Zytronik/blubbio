import { mkdtempSync } from 'node:fs';
import { type Server, type Socket, createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectDiscord, encodeFrame, frameReader } from './discord';

const RETRY_MS = 20;
const MENUS = { details: 'In the menus' };
const SPRINT = { details: 'Playing Sprint' };

let pipe = '';
let server: Server | null = null;
let players: Socket[] = [];
let received: { op: number; body: unknown }[] = [];

function openDiscord(): void {
  server = createServer((socket) => {
    players.push(socket);
    const read = frameReader(({ op, body }) => {
      received.push({ op, body: JSON.parse(body) });
      if (op === 0) socket.write(encodeFrame(1, { cmd: 'DISPATCH', evt: 'READY' }));
    });
    socket.on('data', read);
  }).listen(pipe);
}

function closeDiscord(): void {
  for (const player of players) player.destroy();
  players = [];
  server?.close();
}

function shown(): unknown[] {
  return received.flatMap(({ op, body }) =>
    op === 1 ? [(body as { args: { activity: unknown } }).args.activity] : [],
  );
}

beforeEach(() => {
  received = [];
  const name = `discord-test-${process.pid}-${Math.random()}`;
  pipe =
    process.platform === 'win32'
      ? `\\\\?\\pipe\\${name}`
      : join(mkdtempSync(join(tmpdir(), 'blubbio-')), 'ipc');
});
afterEach(closeDiscord);

describe('connectDiscord', () => {
  it('says who it is, then shows the newest activity', async () => {
    openDiscord();
    const discord = connectDiscord('42', ['/nowhere', pipe], RETRY_MS);
    discord.show(MENUS);
    await vi.waitFor(() => expect(shown()).toEqual([MENUS]));
    expect(received[0]).toEqual({ op: 0, body: { v: 1, client_id: '42' } });
    discord.show(SPRINT);
    discord.show(null);
    await vi.waitFor(() => expect(shown()).toEqual([MENUS, SPRINT, null]));
  });

  it('finds Discord when it starts after the game', async () => {
    connectDiscord('42', [pipe], RETRY_MS).show(MENUS);
    openDiscord();
    await vi.waitFor(() => expect(shown()).toEqual([MENUS]));
  });

  it('shows the activity again after Discord restarts', async () => {
    openDiscord();
    connectDiscord('42', [pipe], RETRY_MS).show(MENUS);
    await vi.waitFor(() => expect(shown()).toEqual([MENUS]));
    closeDiscord();
    openDiscord();
    await vi.waitFor(() => expect(shown()).toEqual([MENUS, MENUS]));
  });

  it("answers Discord's pings", async () => {
    openDiscord();
    connectDiscord('42', [pipe], RETRY_MS).show(MENUS);
    await vi.waitFor(() => expect(shown()).toHaveLength(1));
    players[0]?.write(encodeFrame(3, { at: 1 }));
    await vi.waitFor(() => expect(received.at(-1)).toEqual({ op: 4, body: { at: 1 } }));
  });
});

describe('frameReader', () => {
  it('reads frames however they are cut', () => {
    const bodies: string[] = [];
    const read = frameReader(({ body }) => bodies.push(body));
    const bytes = Buffer.concat([encodeFrame(1, 'Zoë'), encodeFrame(1, 'b')]);
    for (const byte of bytes) read(Buffer.from([byte]));
    read(bytes);
    expect(bodies).toEqual(['"Zoë"', '"b"', '"Zoë"', '"b"']);
  });
});
