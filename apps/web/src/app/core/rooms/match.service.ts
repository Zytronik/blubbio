import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import type { MatchEnd, MatchSnapshot, MatchStart } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ClockService } from './clock.service';
import type { MatchPlayback } from './match-playback';
import { MatchSession } from './match-session';
import { MatchWatch } from './match-watch';
import { ANSWER_TIMEOUT_MS, SocketService } from './socket.service';
import { RoomsStore } from './rooms.store';

export interface FinishedRound {
  start: MatchStart;
  end: MatchEnd;
}

// The match played in the player's room, from its start until the player closes its results.
@Injectable({ providedIn: 'root' })
export class MatchService {
  private readonly socket = inject(SocketService).socket;
  private readonly clock = inject(ClockService);
  private readonly auth = inject(AuthStore);
  private readonly rooms = inject(RoomsStore);
  private syncing = false;

  // Changes with every input: the versus view reads it each frame. Those in the room who
  // don't play watch.
  readonly session = signal<MatchPlayback | null>(null);
  readonly end = signal<MatchEnd | null>(null);
  // This match's rounds that have ended, the last one included; only those seen from the start
  readonly rounds = signal<FinishedRound[]>([]);
  // By seat, kept when a player leaves the room
  readonly usernames = signal<string[]>([]);

  constructor() {
    this.socket.on('match:start', (start) => this.begin({ start, inputs: [] }));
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
    effect(() => {
      const room = this.rooms.room();
      untracked(() => {
        if (room === null) this.close();
        // Already playing when the room is shown: after a reload or in another tab
        else if (room.status === 'playing' && this.session() === null) void this.sync();
      });
    });
  }

  close(): void {
    this.session.set(null);
    this.end.set(null);
    this.rounds.set([]);
  }

  private begin(snapshot: MatchSnapshot): void {
    const { playerIds } = snapshot.start;
    const seat = playerIds.indexOf(this.auth.user()?.id ?? '');
    const room = this.rooms.room();
    const players = room?.players ?? [];
    // A match's first round starts before the room says it's playing.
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
    this.syncing = true;
    try {
      const result = await this.socket.timeout(ANSWER_TIMEOUT_MS).emitWithAck('match:sync');
      const session = this.session();
      if (!result.ok) {
        // Over while this player was away
        if (session && this.end() === null) this.close();
      } else if (session && session.start.startsAt === result.snapshot.start.startsAt) {
        session.resync(result.snapshot);
      } else {
        this.begin(result.snapshot);
      }
    } catch {
      // Asked again on the next desync or reconnect
    } finally {
      this.syncing = false;
    }
  }
}
