import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import type { GameEdit, GameState, MatchState } from '@blubbio/game';
import type { EditTarget, WatchEditResult } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { isTextField } from '../navigation/back-key';
import { SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { every, repeat } from '../time/timers';

export interface DevtoolsBoard {
  player: string;
  target: EditTarget;
  state: GameState;
}

export interface DevtoolsGame {
  id: string;
  title: string;
  boards: DevtoolsBoard[];
}

export interface SharedGame extends DevtoolsGame {
  seenAt: number;
}

type DevtoolsMessage =
  { type: 'game'; game: DevtoolsGame } | { type: 'gone'; id: string } | { type: 'open' };

const DEVTOOLS_WINDOW = 'blubbio-devtools';

export function inDevtoolsWindow(): boolean {
  return window.name === DEVTOOLS_WINDOW;
}
const CHANNEL = 'blubbio-devtools';
const DEVTOOLS_PATH = '/admin/devtools';
const SHARE_MS = 250;
const OPEN_EVERY_MS = 1000;
const GONE_AFTER_MS = 2000;

@Injectable({ providedIn: 'root' })
export class DevtoolsLink {
  private readonly auth = inject(AuthStore);
  private readonly sockets = inject(SocketService);
  private readonly channel = new BroadcastChannel(CHANNEL);
  private readonly found = signal<ReadonlyMap<string, SharedGame>>(new Map());
  private windowSeenAt = -Infinity;

  constructor() {
    const settings = inject(SettingsStore);
    window.addEventListener('keydown', (event) => {
      const bound = settings.settings().controls.devtools.includes(event.code);
      if (!bound || event.repeat || isTextField(event.target) || !this.auth.isAdmin()) return;
      event.preventDefault();
      window.open(DEVTOOLS_PATH, DEVTOOLS_WINDOW, 'popup,width=1000,height=900');
    });
    this.channel.addEventListener('message', ({ data }: MessageEvent<DevtoolsMessage>) =>
      this.receive(data),
    );
  }

  share(describe: () => DevtoolsGame | null): void {
    let shown: string | null = null;
    const forget = (): void => {
      if (shown !== null) this.post({ type: 'gone', id: shown });
      shown = null;
    };
    const stop = repeat(SHARE_MS, () => {
      const open = performance.now() - this.windowSeenAt < GONE_AFTER_MS;
      const game = open && this.auth.isAdmin() ? describe() : null;
      if (game?.id !== shown) forget();
      shown = game?.id ?? null;
      if (game) this.post({ type: 'game', game });
    });
    inject(DestroyRef).onDestroy(() => {
      stop();
      forget();
    });
  }

  announce(): void {
    this.post({ type: 'open' });
    every(OPEN_EVERY_MS, () => this.post({ type: 'open' }));
  }

  games(now: number): SharedGame[] {
    return [...this.found().values()].filter((game) => now - game.seenAt < GONE_AFTER_MS);
  }

  edit(target: EditTarget, edit: GameEdit): Promise<WatchEditResult> {
    return this.sockets.ask('watch:edit', { target, edit });
  }

  private receive(message: DevtoolsMessage): void {
    switch (message.type) {
      case 'open':
        this.windowSeenAt = performance.now();
        return;
      case 'game':
        this.found.update((found) =>
          new Map(found).set(message.game.id, { ...message.game, seenAt: performance.now() }),
        );
        return;
      case 'gone':
        this.found.update((found) => {
          const left = new Map(found);
          left.delete(message.id);
          return left;
        });
    }
  }

  private post(message: DevtoolsMessage): void {
    this.channel.postMessage(message);
  }
}

export function soloGame(playerId: string, player: string, state: GameState): DevtoolsGame {
  return {
    id: `solo ${playerId}`,
    title: `${player}'s solo game`,
    boards: [{ player, target: { kind: 'solo', playerId }, state }],
  };
}

export function matchGame(
  roomId: string,
  usernames: string[],
  { boards }: MatchState,
): DevtoolsGame {
  return {
    id: `match ${roomId}`,
    title: `Match: ${usernames.join(' vs ')}`,
    boards: boards.map((state, seat) => ({
      player: usernames[seat] ?? `Seat ${seat + 1}`,
      target: { kind: 'match', roomId, seat },
      state,
    })),
  };
}
