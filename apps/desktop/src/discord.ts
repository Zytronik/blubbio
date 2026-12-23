import { type Socket, connect } from 'node:net';
import { join } from 'node:path';

const HANDSHAKE = 0;
const FRAME = 1;
const PING = 3;
const PONG = 4;
const HEADER_BYTES = 8;
const PIPES = 10;
const LINUX_PACKAGES = ['', 'app/com.discordapp.Discord', 'snap.discord'];
const RETRY_MS = 15_000;

interface Frame {
  op: number;
  body: string;
}

export interface Discord {
  show(activity: object | null): void;
}

function discordPipes(): string[] {
  const numbers = Array.from({ length: PIPES }, (_, index) => `discord-ipc-${index}`);
  if (process.platform === 'win32') return numbers.map((name) => `\\\\?\\pipe\\${name}`);
  const { XDG_RUNTIME_DIR, TMPDIR } = process.env;
  const folder = XDG_RUNTIME_DIR ?? TMPDIR ?? '/tmp';
  return LINUX_PACKAGES.flatMap((place) => numbers.map((name) => join(folder, place, name)));
}

export function encodeFrame(op: number, body: unknown): Buffer {
  const text = Buffer.from(JSON.stringify(body));
  const header = Buffer.alloc(HEADER_BYTES);
  header.writeInt32LE(op, 0);
  header.writeInt32LE(text.length, 4);
  return Buffer.concat([header, text]);
}

export function frameReader(read: (frame: Frame) => void): (chunk: Buffer) => void {
  let unread = Buffer.alloc(0);
  return (chunk) => {
    unread = Buffer.concat([unread, chunk]);
    while (unread.length >= HEADER_BYTES) {
      const end = HEADER_BYTES + unread.readInt32LE(4);
      if (unread.length < end) return;
      read({ op: unread.readInt32LE(0), body: unread.toString('utf8', HEADER_BYTES, end) });
      unread = unread.subarray(end);
    }
  };
}

function openPipe(path: string): Promise<Socket | null> {
  return new Promise((resolve) => {
    const socket = connect(path);
    socket.once('connect', () => resolve(socket));
    socket.on('error', () => resolve(null));
  });
}

async function openFirst(paths: readonly string[]): Promise<Socket | null> {
  for (const path of paths) {
    const socket = await openPipe(path);
    if (socket) return socket;
  }
  return null;
}

export function connectDiscord(appId: string, paths = discordPipes(), retryMs = RETRY_MS): Discord {
  let shown: object | null = null;
  let ready: Socket | null = null;
  let sent = 0;

  const send = (): void => {
    const args = { pid: process.pid, activity: shown };
    ready?.write(encodeFrame(FRAME, { cmd: 'SET_ACTIVITY', args, nonce: String(sent++) }));
  };

  const open = async (): Promise<void> => {
    const socket = await openFirst(paths);
    if (!socket) {
      setTimeout(() => void open(), retryMs);
      return;
    }
    const read = frameReader(({ op, body }) => {
      if (op === PING) socket.write(encodeFrame(PONG, JSON.parse(body)));
      if (op !== FRAME || ready) return;
      ready = socket;
      send();
    });
    socket.on('data', read);
    socket.on('close', () => {
      ready = null;
      setTimeout(() => void open(), retryMs);
    });
    socket.write(encodeFrame(HANDSHAKE, { v: 1, client_id: appId }));
  };
  void open();

  return {
    show(activity): void {
      shown = activity;
      send();
    },
  };
}
