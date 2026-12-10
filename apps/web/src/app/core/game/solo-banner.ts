import type { GameState } from '@blubbio/game';

const COUNTDOWN_STEP_MS = 300;
const COUNTDOWN_STEPS = ['3', '2', '1'];
export const SOLO_LOST = 'Topped out';
export const SOLO_COUNTDOWN_MS = COUNTDOWN_STEPS.length * COUNTDOWN_STEP_MS;

export function soloBanner(
  status: GameState['status'],
  countdownLeft: number,
  t: number,
): string | null {
  if (status === 'won') return 'Finished!';
  if (status === 'lost') return SOLO_LOST;
  if (countdownLeft > 0) {
    const step = Math.floor((SOLO_COUNTDOWN_MS - countdownLeft) / COUNTDOWN_STEP_MS);
    return COUNTDOWN_STEPS[step] ?? null;
  }
  return t < COUNTDOWN_STEP_MS ? 'Go!' : null;
}
