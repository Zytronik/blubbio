import type { GameState } from '@blubbio/game';

export function endBanner(status: GameState['status'], solo: boolean): string | null {
  if (status === 'won') return 'Finished!';
  if (status === 'lost') return solo ? 'Topped out' : 'KO';
  return null;
}
