import { Injectable, inject, signal } from '@angular/core';
import { SocketService } from './socket.service';

const PING_TIMEOUT_MS = 2000;
const SYNC_PINGS = 5;

// The server's clock, which matches are timed by.
@Injectable({ providedIn: 'root' })
export class ClockService {
  private readonly socket = inject(SocketService).socket;
  private offset = 0;
  private fastest = Infinity;
  readonly synced = signal(false);
  readonly ping = signal<number | null>(null);

  // now: performance.now() or an event's timeStamp
  serverTime(now: number): number {
    return now + this.offset;
  }

  // A server time as `performance.now()` here
  localTime(serverTime: number): number {
    return serverTime - this.offset;
  }

  // Clocks drift apart, so each match measures afresh. Until then the last offset stands.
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
      // The fastest answer has the least room for the way there and back to differ.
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
