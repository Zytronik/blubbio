import { MODE_VARIANTS, type GameMode, type Variant } from '@blubbio/shared';

export const GAME_MODE_NAMES: Readonly<Record<GameMode, string>> = {
  sprint: 'Sprint',
  versus: 'Versus',
  highscore: 'Highscore',
  survival: 'Survival',
};

export const VARIANT_NAMES: Readonly<Record<Variant, string>> = {
  standard: 'Standard',
  ranked: 'Ranked',
  steady: 'Steady',
  rising: 'Rising',
  timed: 'Timed',
  fading: 'Fading',
  mods: 'Mods',
  classic: 'Classic',
  headStart: 'Head start',
};

export function variantTabs(mode: GameMode): { id: Variant; label: string }[] {
  return MODE_VARIANTS[mode].map((id) => ({ id, label: VARIANT_NAMES[id] }));
}

// "Highscore rising", or the mode alone when it has one variant
export function boardName(mode: GameMode, variant: Variant): string {
  const name = GAME_MODE_NAMES[mode];
  return MODE_VARIANTS[mode].length > 1 ? `${name} ${VARIANT_NAMES[variant].toLowerCase()}` : name;
}
