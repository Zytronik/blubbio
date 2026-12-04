import type { GameSettings } from '@blubbio/game';
import { Injectable } from '@nestjs/common';
import {
  MAX_GAME_INPUTS,
  type LiveSolo,
  type RunningGame,
  type SessionUser,
  type SoloProgress,
  type SoloStart,
  playerIdentity,
} from '@blubbio/shared';

// Solo games in progress, as the players' tabs report them, with their inputs so far for admins
// to watch; in memory like the rooms.
@Injectable()
export class RunningGamesService {
  private readonly games = new Map<string, LiveSolo>();

  all(): RunningGame[] {
    return [...this.games.values()].map(({ player, mode, startedAt }) => ({
      player,
      mode,
      startedAt,
    }));
  }

  get(playerId: string): LiveSolo | null {
    const game = this.games.get(playerId);
    return game ? { ...game, inputs: [...game.inputs] } : null;
  }

  start(user: SessionUser, start: SoloStart, settings: GameSettings): LiveSolo {
    const game: LiveSolo = {
      player: playerIdentity(user),
      ...start,
      settings,
      startedAt: new Date().toISOString(),
      t: 0,
      inputs: [],
    };
    this.games.set(user.id, game);
    return { ...game, inputs: [] };
  }

  // `false` when it doesn't follow on from what came before.
  progress(playerId: string, { t, inputs }: SoloProgress): boolean {
    const game = this.games.get(playerId);
    const [first] = inputs;
    if (!game || t < game.t || (first && first.t < game.t)) return false;
    if (game.inputs.length + inputs.length > MAX_GAME_INPUTS) return false;
    game.t = t;
    game.inputs.push(...inputs);
    return true;
  }

  end(playerId: string): boolean {
    return this.games.delete(playerId);
  }
}
