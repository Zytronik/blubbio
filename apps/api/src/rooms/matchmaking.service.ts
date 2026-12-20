import { Injectable } from '@nestjs/common';
import { pairQueue, type RoomPlayer } from '@blubbio/shared';
import type { Ms } from '@blubbio/game';

interface Queued {
  player: RoomPlayer;
  rating: number;
  since: number;
  startingIn: Pair | null;
}

export type Pair = [RoomPlayer, RoomPlayer];

@Injectable()
export class MatchmakingService {
  private readonly queue = new Map<string, Queued>();
  private readonly joining = new Set<string>();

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

  startJoining(playerId: string): void {
    this.joining.add(playerId);
  }

  isJoining(playerId: string): boolean {
    return this.joining.has(playerId);
  }

  join(player: RoomPlayer, rating: number, now: number): boolean {
    const queued = this.queue.get(player.id);
    if (!this.joining.delete(player.id) && !queued) return false;
    this.queue.set(player.id, {
      player,
      rating,
      since: queued?.since ?? now,
      startingIn: queued?.startingIn ?? null,
    });
    return true;
  }

  leave(playerId: string): boolean {
    this.joining.delete(playerId);
    return this.queue.delete(playerId);
  }

  match(now: number, canPlay: (playerId: string) => boolean): Pair[] {
    const entries = [...this.queue.values()]
      .filter(({ player, startingIn }) => startingIn === null && canPlay(player.id))
      .map(({ player, rating, since }) => ({ id: player.id, rating, since }));
    return pairQueue(entries, now).flatMap(([first, second]) => {
      const a = this.queue.get(first);
      const b = this.queue.get(second);
      if (!a || !b) return [];
      const pair: Pair = [a.player, b.player];
      a.startingIn = pair;
      b.startingIn = pair;
      return [pair];
    });
  }

  claim(pair: Pair): Pair | null {
    const [a, b] = pair.map(({ id }) => this.queue.get(id));
    if (a?.startingIn !== pair || b?.startingIn !== pair) {
      this.release(pair);
      return null;
    }
    for (const { id } of pair) this.queue.delete(id);
    return [a.player, b.player];
  }

  release(pair: Pair): void {
    for (const { id } of pair) {
      const queued = this.queue.get(id);
      if (queued?.startingIn === pair) queued.startingIn = null;
    }
  }
}
