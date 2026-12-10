import type { GameEntity } from './game.entity';

export const GAME_MATCH_ID = 'COALESCE(game.replayId, game.id)';

export function matchIdOf({ id, replayId }: Pick<GameEntity, 'id' | 'replayId'>): string {
  return replayId ?? id;
}
