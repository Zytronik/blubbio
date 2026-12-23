import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import type { MatchEnd, MatchSnapshot, MatchStart } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { DevtoolsLink, matchGame } from '../devtools/devtools-link';
import { ClockService } from './clock.service';
import type { MatchPlayback } from './match-playback';
import { MatchSession } from './match-session';
import { MatchWatch } from './match-watch';
import { SocketService } from './socket.service';
import { RoomsStore } from './rooms.store';
import { ToastStore } from '../toasts/toast.store';
import { whilePending } from '../pending/pending';

export interface FinishedRound {
  start: MatchStart;
  end: MatchEnd;
}

@Injectable({ providedIn: 'root' })
export class MatchService {
  private readonly sockets = inject(SocketService);
  private readonly socket = this.sockets.socket;
  private readonly clock = inject(ClockService);
  private readonly auth = inject(AuthStore);
  private readonly rooms = inject(RoomsStore);
  private readonly toasts = inject(ToastStore);
  private syncing = false;

  readonly session = signal<MatchPlayback | null>(null);
  readonly end = signal<MatchEnd | null>(null);
  readonly rounds = signal<FinishedRound[]>([]);
  readonly usernames = signal<string[]>([]);

  constructor() {
    this.socket.on('match:start', (start) => {
      this.announceGame(start);
      this.begin({ start, inputs: [] });
    });
    this.socket.on('match:input', (input) => this.session()?.receiveInput(input));
    this.socket.on('match:tick', (tick) => {
      if (this.session()?.receiveTick(tick)) void this.sync();
    });
    this.socket.on('match:end', (end) => {
      const session = this.session();
      session?.stop();
      if (session) this.rounds.update((rounds) => [...rounds, { start: session.start, end }]);
      this.end.set(end);
    });
    this.socket.on('disconnect', () => {
      const session = this.session();
      if (session instanceof MatchSession) session.disconnected();
    });
    this.socket.on('connect', () => {
      if (this.session() && this.end() === null) void this.sync();
    });
    inject(DevtoolsLink).share(() => {
      const session = this.session();
      const room = this.rooms.room();
      return session && room ? matchGame(room.id, this.usernames(), session.state) : null;
    });
    effect(() => {
      const room = this.rooms.room();
      untracked(() => {
        if (room === null) this.close();
        else if (room.status === 'playing' && this.session() === null) void this.sync();
      });
    });
  }

  close(): void {
    this.session.set(null);
    this.end.set(null);
    this.rounds.set([]);
  }

  private announceGame({ playerIds }: MatchStart): void {
    const room = this.rooms.room();
    const isFirstRound = room?.status === 'waiting';
    if (!isFirstRound || !playerIds.includes(this.auth.user()?.id ?? '')) return;
    this.toasts.success(
      { icon: 'game', title: 'Your game is starting!', text: 'Get ready to play.' },
      'high',
      `/rooms/${room.id}`,
    );
  }

  private begin(snapshot: MatchSnapshot): void {
    const { playerIds } = snapshot.start;
    const seat = playerIds.indexOf(this.auth.user()?.id ?? '');
    const room = this.rooms.room();
    const players = room?.players ?? [];
    if (room?.status !== 'playing') this.rounds.set([]);
    this.usernames.set(
      playerIds.map((id) => players.find((player) => player.id === id)?.username ?? 'Player'),
    );
    if (seat === -1) {
      this.session.set(new MatchWatch(snapshot));
    } else {
      const session: MatchSession = new MatchSession(snapshot, seat, (input) =>
        this.socket.emit('match:input', input, (result) => session.receiveAck(result)),
      );
      this.session.set(session);
    }
    this.end.set(null);
    void this.clock.sync();
  }

  private async sync(): Promise<void> {
    if (this.syncing) return;
    const result = await whilePending(
      (on) => (this.syncing = on),
      () => this.sockets.ask('match:sync'),
    ).catch(() => null);
    if (result === null) return;
    const session = this.session();
    if (!result.ok) {
      if (session && this.end() === null) this.close();
    } else if (session && session.start.startsAt === result.snapshot.start.startsAt) {
      session.resync(result.snapshot);
    } else {
      this.begin(result.snapshot);
    }
  }
}
