import { Injectable, inject, signal } from '@angular/core';
import type { GameEdit, GameState, MatchState } from '@blubbio/game';
import type { EditTarget, WatchEdit } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { isTextField } from '../navigation/back-key';
import { SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { repeat } from '../time/timers';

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
  source: string;
  seenAt: number;
}

export type EditOutcome = { ok: true } | { ok: false; error: string };

type DevtoolsMessage =
  | { type: 'game'; source: string; game: DevtoolsGame }
  | { type: 'gone'; source: string; id: string }
  | { type: 'edit'; source: string; request: WatchEdit; requestId: string }
  | { type: 'edited'; requestId: string; outcome: EditOutcome };

const CHANNEL = 'blubbio-devtools';
const DEVTOOLS_PATH = '/admin/devtools';
const SHARE_MS = 250;
const GONE_AFTER_MS = 2000;
const EDIT_TIMEOUT_MS = 5000;

@Injectable({ providedIn: 'root' })
export class DevtoolsLink {
  private readonly auth = inject(AuthStore);
  private readonly sockets = inject(SocketService);
  private readonly channel = new BroadcastChannel(CHANNEL);
  private readonly source = crypto.randomUUID();
  private readonly waiting = new Map<string, (outcome: EditOutcome) => void>();
  private readonly found = signal<ReadonlyMap<string, SharedGame>>(new Map());

  constructor() {
    const settings = inject(SettingsStore);
    window.addEventListener('keydown', (event) => {
      const bound = settings.settings().controls.devtools.includes(event.code);
      if (!bound || event.repeat || isTextField(event.target) || !this.auth.isAdmin()) return;
      event.preventDefault();
      window.open(DEVTOOLS_PATH, 'blubbio-devtools', 'popup,width=1000,height=900');
    });
    this.channel.addEventListener('message', ({ data }: MessageEvent<DevtoolsMessage>) => {
      void this.receive(data);
    });
  }

  share(describe: () => DevtoolsGame | null): () => void {
    let shown: string | null = null;
    const post = (): void => {
      if (!this.auth.isAdmin()) return;
      const game = describe();
      if (shown !== null && shown !== game?.id)
        this.post({ type: 'gone', source: this.source, id: shown });
      shown = game?.id ?? null;
      if (game) this.post({ type: 'game', source: this.source, game });
    };
    const stop = repeat(SHARE_MS, post);
    return () => {
      stop();
      if (shown !== null) this.post({ type: 'gone', source: this.source, id: shown });
    };
  }

  games(now: number): SharedGame[] {
    return [...this.found().values()].filter((game) => now - game.seenAt < GONE_AFTER_MS);
  }

  edit(game: SharedGame, target: EditTarget, edit: GameEdit): Promise<EditOutcome> {
    const requestId = crypto.randomUUID();
    const answer = new Promise<EditOutcome>((resolve) => {
      const timeout = setTimeout(
        () => resolve({ ok: false, error: 'The watching tab did not answer. Is it still open?' }),
        EDIT_TIMEOUT_MS,
      );
      this.waiting.set(requestId, (outcome) => {
        clearTimeout(timeout);
        resolve(outcome);
      });
    });
    this.post({ type: 'edit', source: game.source, request: { target, edit }, requestId });
    return answer.finally(() => this.waiting.delete(requestId));
  }

  private async receive(message: DevtoolsMessage): Promise<void> {
    switch (message.type) {
      case 'game': {
        const key = keyOf(message.source, message.game.id);
        const shared = { ...message.game, source: message.source, seenAt: performance.now() };
        this.found.update((found) => new Map(found).set(key, shared));
        return;
      }
      case 'gone':
        this.found.update((found) => {
          const left = new Map(found);
          left.delete(keyOf(message.source, message.id));
          return left;
        });
        return;
      case 'edited':
        this.waiting.get(message.requestId)?.(message.outcome);
        return;
      case 'edit': {
        if (message.source !== this.source) return;
        const outcome = await this.sockets
          .ask('watch:edit', message.request)
          .catch((): EditOutcome => ({ ok: false, error: 'The server did not answer.' }));
        this.post({ type: 'edited', requestId: message.requestId, outcome });
      }
    }
  }

  private post(message: DevtoolsMessage): void {
    this.channel.postMessage(message);
  }
}

function keyOf(source: string, id: string): string {
  return `${source} ${id}`;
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
