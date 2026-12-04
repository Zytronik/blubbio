import type { GameState } from '@blubbio/game';

const COUNTDOWN_STEP_MS = 300;
const COUNTDOWN_STEPS = ['3', '2', '1'];
export const SOLO_COUNTDOWN_MS = COUNTDOWN_STEPS.length * COUNTDOWN_STEP_MS;

// What a solo game shows over its board: the countdown, "Go!" or how it ended. The player's view
// and a watcher's show the same.
export function soloBanner(
  status: GameState['status'],
  countdownLeft: number,
  t: number,
): string | null {
  if (status === 'won') return 'Finished!';
  if (status === 'lost') return 'Topped out';
  if (countdownLeft > 0) {
    const step = Math.floor((SOLO_COUNTDOWN_MS - countdownLeft) / COUNTDOWN_STEP_MS);
    return COUNTDOWN_STEPS[step] ?? null;
  }
  return t < COUNTDOWN_STEP_MS ? 'Go!' : null;
}
