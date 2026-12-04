import { Injectable } from '@nestjs/common';
import type { RunningGame, SessionUser, SoloMode } from '@blubbio/shared';

// Solo games in progress, as the players' tabs report them; in memory like the rooms.
@Injectable()
export class RunningGamesService {
  private readonly games = new Map<string, RunningGame>();

  all(): RunningGame[] {
    return [...this.games.values()];
  }

  start({ id, username, role }: SessionUser, mode: SoloMode): void {
    this.games.set(id, {
      player: { id, username, isGuest: role === 'guest' },
      mode,
      startedAt: new Date().toISOString(),
    });
  }

  end(playerId: string): void {
    this.games.delete(playerId);
  }
}
