import { Injectable, effect, inject, untracked } from '@angular/core';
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
import { io, type Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';

export type GameSocket = Socket<
  RoomServerEvents &
    MatchServerEvents &
    WatchServerEvents &
    SocialServerEvents &
    RankedServerEvents,
  RoomClientEvents & MatchClientEvents & WatchClientEvents & RankedClientEvents
>;
type AnsweredSocket = ReturnType<GameSocket['timeout']>;

const ANSWER_TIMEOUT_MS = 8000;
export const NO_ANSWER = "The server didn't answer. Are you online?";

@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly auth = inject(AuthStore);
  readonly socket: GameSocket = io(environment.apiUrl, {
    autoConnect: false,
    auth: (send) => send({ token: this.auth.accessToken() }),
  });

  readonly ask: AnsweredSocket['emitWithAck'] = (event, ...args) =>
    this.socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck(event, ...args);

  constructor() {
    this.socket.on('connect_error', (error) => {
      if (error.message !== 'unauthorized') return;
      void this.auth.refresh().then((token) => {
        if (token !== null) this.socket.connect();
      });
    });
    effect(() => {
      const playerId = this.auth.user()?.id ?? null;
      untracked(() => {
        this.socket.disconnect();
        if (playerId !== null) this.socket.connect();
      });
    });
  }
}
