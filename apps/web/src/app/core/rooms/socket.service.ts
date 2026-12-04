import { Injectable, effect, inject, untracked } from '@angular/core';
import type {
  MatchClientEvents,
  MatchServerEvents,
  RoomClientEvents,
  RoomServerEvents,
} from '@blubbio/shared';
import { io, type Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthStore } from '../auth/auth.store';

type GameSocket = Socket<
  RoomServerEvents & MatchServerEvents,
  RoomClientEvents & MatchClientEvents
>;

@Injectable({ providedIn: 'root' })
export class SocketService {
  private readonly auth = inject(AuthStore);
  readonly socket: GameSocket = io(environment.apiUrl, {
    autoConnect: false,
    auth: (send) => send({ token: this.auth.accessToken() }),
  });

  constructor() {
    // The server checks the token only when connecting: an expired one gets refreshed first.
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
