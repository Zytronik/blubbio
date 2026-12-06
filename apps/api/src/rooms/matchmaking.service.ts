import { Injectable } from '@nestjs/common';
import { pairQueue, type RoomPlayer } from '@blubbio/shared';

interface Queued {
  player: RoomPlayer;
  rating: number;
  since: number;
}

// The ranked queue. Like rooms, it lives in this one API instance's memory.
@Injectable()
export class MatchmakingService {
  private readonly queue = new Map<string, Queued>();

  get size(): number {
    return this.queue.size;
  }

  has(playerId: string): boolean {
    return this.queue.has(playerId);
  }

  // ms the player has waited; null when they're not queued
  waited(playerId: string, now: number): number | null {
    const queued = this.queue.get(playerId);
    return queued ? now - queued.since : null;
  }

  join(player: RoomPlayer, rating: number, now: number): void {
    const since = this.queue.get(player.id)?.since ?? now;
    this.queue.set(player.id, { player, rating, since });
  }

  // Whether they were queued
  leave(playerId: string): boolean {
    return this.queue.delete(playerId);
  }

  // Pairs those `canPlay` allows and takes them out of the queue.
  match(now: number, canPlay: (playerId: string) => boolean): [RoomPlayer, RoomPlayer][] {
    const entries = [...this.queue.values()]
      .filter(({ player }) => canPlay(player.id))
      .map(({ player, rating, since }) => ({ id: player.id, rating, since }));
    return pairQueue(entries, now).flatMap(([first, second]) => {
      const a = this.queue.get(first)?.player;
      const b = this.queue.get(second)?.player;
      this.queue.delete(first);
      this.queue.delete(second);
      return a && b ? [[a, b] as [RoomPlayer, RoomPlayer]] : [];
    });
  }
}
