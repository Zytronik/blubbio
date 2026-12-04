import type { GameMode } from './games';
import type { Room, RoomPlayer } from './rooms';

export type RunningGamePlayer = Omit<RoomPlayer, 'connected'>;

export interface RunningGame {
  player: RunningGamePlayer;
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
