import type {
  MatchClientEvents,
  MatchServerEvents,
  RankedClientEvents,
  RankedServerEvents,
  RoomClientEvents,
  RoomServerEvents,
  SocialServerEvents,
  WatchClientEvents,
  WatchServerEvents,
} from '@blubbio/shared';
import { type Socket, io } from 'socket.io-client';
import { afterEach } from 'vitest';

export type GameSocket = Socket<
  RoomServerEvents &
    MatchServerEvents &
    WatchServerEvents &
    RankedServerEvents &
    SocialServerEvents,
  RoomClientEvents & MatchClientEvents & WatchClientEvents & RankedClientEvents
>;

// Sockets a test opened, closed after it
export function useSockets(url: () => string): (token: string) => Promise<GameSocket> {
  const open: GameSocket[] = [];
  // Rooms and games live in memory, and a dropped socket keeps its seat a while: each socket
  // leaves everything first, and the clock's answer shows the server got that far.
  afterEach(async () => {
    for (const socket of open.splice(0)) {
      if (socket.connected) {
        socket.emit('room:leave');
        socket.emit('solo:end');
        socket.emit('ranked:leave');
        await socket.emitWithAck('clock:sync');
      }
      socket.disconnect();
    }
  });
  return async (token: string): Promise<GameSocket> => {
    const socket: GameSocket = io(url(), {
      auth: { token },
      transports: ['websocket'],
      forceNew: true,
    });
    open.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    return socket;
  };
}
