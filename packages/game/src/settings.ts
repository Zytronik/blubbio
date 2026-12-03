export type Messiness = 'copyClean' | 'clean' | 'regular' | 'bad' | 'worst' | 'v1';

export const MESSINESS: Readonly<Record<Messiness, { colors: number; pairs: number }>> = {
  copyClean: { colors: 4, pairs: 3 },
  clean: { colors: 4, pairs: 3 },
  regular: { colors: 5, pairs: 1 },
  bad: { colors: 5, pairs: 0 },
  worst: { colors: 7, pairs: 0 },
  v1: { colors: 7, pairs: 1 },
};

export type Floating = 'stay' | 'drop' | 'count';

export interface GameRules {
  columns: number;
  rows: number;
  deathRows: number;
  colors: number;
  minAngle: number;
  maxAngle: number;
  flightHitbox: number;
  bagSize: number;
  clearSize: number;
}

export const DEFAULT_RULES: GameRules = {
  columns: 8,
  rows: 15,
  deathRows: 3,
  colors: 7,
  minAngle: 12,
  maxAngle: 168,
  flightHitbox: 0.35,
  bagSize: 10,
  clearSize: 3,
};

export interface GameSettings {
  rules: GameRules;
  previewSize: number;
  floating: Floating;
  prefillRows: number;
  prefillMessiness: Messiness;
  refillRows: number;
  refillMessiness: Messiness;
  garbageMessiness: Messiness;
  garbageDelay: number;
  maxGarbageAtOnce: number;
  clearTarget: number | null;
}

export const SPRINT_SETTINGS: GameSettings = {
  rules: DEFAULT_RULES,
  previewSize: 5,
  floating: 'count',
  prefillRows: 7,
  prefillMessiness: 'v1',
  refillRows: 2,
  refillMessiness: 'v1',
  garbageMessiness: 'v1',
  garbageDelay: 1000,
  maxGarbageAtOnce: 3,
  clearTarget: 100,
};

export interface HandlingSettings {
  aimSpeed: number;
  toggleAimSpeed: number;
}

export const DEFAULT_HANDLING: HandlingSettings = {
  aimSpeed: 60,
  toggleAimSpeed: 1,
};
