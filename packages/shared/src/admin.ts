import type { GameMode } from './games';
import type { Room, RoomPlayer } from './rooms';

export interface RunningGame {
  player: Omit<RoomPlayer, 'connected'>;
  mode: GameMode;
  // ISO time
  startedAt: string;
}

export interface AdminRoom extends Room {
  // ISO times; `gameStartedAt` only while a game is on.
  createdAt: string;
  gameStartedAt: string | null;
  // Players kicked from it, who can't come back.
  kicked: number;
}
