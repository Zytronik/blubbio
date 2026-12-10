import { Injectable } from '@nestjs/common';
import { pairQueue, type RoomPlayer } from '@blubbio/shared';
import type { Ms } from '@blubbio/game';

interface Queued {
  player: RoomPlayer;
  rating: number;
  since: number;
  starting: boolean;
}

export type Pair = [RoomPlayer, RoomPlayer];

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
    const queued = this.queue.get(player.id);
    this.queue.set(player.id, {
      player,
      rating,
      since: queued?.since ?? now,
      starting: queued?.starting ?? false,
    });
  }

  leave(playerId: string): boolean {
    return this.queue.delete(playerId);
  }

  match(now: number, canPlay: (playerId: string) => boolean): Pair[] {
    const entries = [...this.queue.values()]
      .filter(({ player, starting }) => !starting && canPlay(player.id))
      .map(({ player, rating, since }) => ({ id: player.id, rating, since }));
    return pairQueue(entries, now).flatMap(([first, second]) => {
      const a = this.queue.get(first);
      const b = this.queue.get(second);
      if (!a || !b) return [];
      a.starting = true;
      b.starting = true;
      return [[a.player, b.player] as Pair];
    });
  }

  claim(pair: Pair): boolean {
    const claimed = pair.every(({ id }) => this.queue.get(id)?.starting === true);
    for (const { id } of pair) {
      if (claimed) this.queue.delete(id);
      else this.release(id);
    }
    return claimed;
  }

  release(playerId: string): void {
    const queued = this.queue.get(playerId);
    if (queued) queued.starting = false;
  }
}
