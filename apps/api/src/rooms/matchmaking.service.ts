import { Injectable } from '@nestjs/common';
import { pairQueue, type RoomPlayer } from '@blubbio/shared';
import type { Ms } from '@blubbio/game';

interface Queued {
  player: RoomPlayer;
  rating: number;
  since: number;
}

@Injectable()
export class MatchmakingService {
  private readonly queue = new Map<string, Queued>();

  get size(): number {
    return this.queue.size;
  }

  has(playerId: string): boolean {
    return this.queue.has(playerId);
  }

  waited(playerId: string, now: Ms): Ms | null {
    const queued = this.queue.get(playerId);
    return queued ? now - queued.since : null;
  }

  join(player: RoomPlayer, rating: number, now: number): void {
    const since = this.queue.get(player.id)?.since ?? now;
    this.queue.set(player.id, { player, rating, since });
  }

  leave(playerId: string): boolean {
    return this.queue.delete(playerId);
  }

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
