import type { GameEntity } from './game.entity';

export function matchIdSql(alias: string): string {
  return `COALESCE(${alias}.replay_id, ${alias}.id)`;
}

export function matchIdOf({ id, replayId }: Pick<GameEntity, 'id' | 'replayId'>): string {
  return replayId ?? id;
}
