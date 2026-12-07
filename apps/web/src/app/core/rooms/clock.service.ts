import { Injectable, inject, signal } from '@angular/core';
import { SocketService } from './socket.service';
import type { Ms } from '@blubbio/game';
import type { PerformanceTime } from '../time/performance-time';

const PING_TIMEOUT_MS = 2000;
const SYNC_PINGS = 5;

@Injectable({ providedIn: 'root' })
export class ClockService {
  private readonly socket = inject(SocketService).socket;
  private offset = 0;
  private fastest = Infinity;
  readonly synced = signal(false);
  readonly ping = signal<number | null>(null);

  serverTime(now: PerformanceTime): Ms {
    return now + this.offset;
  }

  localTime(serverTime: Ms): PerformanceTime {
    return serverTime - this.offset;
  }

  async sync(): Promise<void> {
    this.fastest = Infinity;
    for (let i = 0; i < SYNC_PINGS; i++) await this.measure();
  }

  async measure(): Promise<void> {
    const sent = performance.now();
    try {
      const serverTime = await this.socket.timeout(PING_TIMEOUT_MS).emitWithAck('clock:sync');
      const received = performance.now();
      const roundTrip = received - sent;
      this.ping.set(Math.round(roundTrip));
      if (roundTrip < this.fastest) {
        this.fastest = roundTrip;
        this.offset = serverTime + roundTrip / 2 - received;
        this.synced.set(true);
      }
    } catch {
      this.ping.set(null);
    }
  }
}
