import type { GameMode, Variant } from '@blubbio/shared';

export const GAME_MODE_NAMES: Readonly<Record<GameMode, string>> = {
  sprint: 'Sprint',
  versus: 'Versus',
  highscore: 'Highscore',
};

export const VARIANT_NAMES: Readonly<Record<Variant, string>> = {
  standard: 'Standard',
  steady: 'Steady',
  rising: 'Rising',
  timed: 'Timed',
  fading: 'Fading',
  mods: 'Mods',
};
