export const MESSINESS = ['copyClean', 'clean', 'regular', 'bad', 'worst', 'v1'] as const;
export type Messiness = (typeof MESSINESS)[number];

// How many colors a garbage row draws from, and how many pairs it leaves. `copyClean` and `v1`
// also pick colors their own way.
export interface MessinessLevel {
  colors: number;
  pairs: number;
}

export type MessinessTable = Readonly<Record<Messiness, MessinessLevel>>;

export const DEFAULT_MESSINESS: MessinessTable = {
  copyClean: { colors: 4, pairs: 3 },
  clean: { colors: 4, pairs: 3 },
  regular: { colors: 5, pairs: 1 },
  bad: { colors: 5, pairs: 0 },
  worst: { colors: 7, pairs: 0 },
  v1: { colors: 7, pairs: 1 },
};

export const FLOATING = ['stay', 'drop', 'count'] as const;
export type Floating = (typeof FLOATING)[number];

// Rows sent for a clear: by how many bubbles it went past `clearSize` (the last entry for anything
// bigger), each worth `flat + perCombo × combo + perHalfCombo × ⌊combo / 2⌋`.
export interface AttackRule {
  flat: number;
  perCombo: number;
  perHalfCombo: number;
}

export interface AttackTable {
  byExtraBubbles: AttackRule[];
  perfectClear: number;
}

export const DEFAULT_ATTACK: AttackTable = {
  byExtraBubbles: [
    { flat: 0, perCombo: 0, perHalfCombo: 1 },
    { flat: 2, perCombo: 1, perHalfCombo: 1 },
    { flat: 2, perCombo: 1, perHalfCombo: 0 },
  ],
  perfectClear: 7,
};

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

const DEFAULT_RULES: GameRules = {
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
  messiness: MessinessTable;
  attack: AttackTable;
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
  messiness: DEFAULT_MESSINESS,
  attack: DEFAULT_ATTACK,
  garbageDelay: 1000,
  maxGarbageAtOnce: 3,
  clearTarget: 100,
};

// A first guess to tune in playtests. garbageDelay hides lag: it must stay above the input grace
// plus a player's lag, or late inputs start moving bubbles that already landed.
export const VERSUS_SETTINGS: GameSettings = {
  ...SPRINT_SETTINGS,
  floating: 'drop',
  refillRows: 0,
  clearTarget: null,
};

export interface HandlingSettings {
  aimSpeed: number;
  toggleAimSpeed: number;
}

export const DEFAULT_HANDLING: HandlingSettings = {
  aimSpeed: 60,
  toggleAimSpeed: 1,
};
