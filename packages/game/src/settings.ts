import type { Ms, Percent, Tenths } from './units';

export const MESSINESS = ['copyClean', 'clean', 'regular', 'bad', 'worst', 'v1'] as const;
export type Messiness = (typeof MESSINESS)[number];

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

export interface AttackRule {
  flat: number;
  perCombo: number;
  perHalfCombo: number;
}

export interface AttackTable {
  byExtraBubbles: AttackRule[];
  perfectClear: number;
  burningClear: Percent;
}

export const DEFAULT_ATTACK: AttackTable = {
  byExtraBubbles: [
    { flat: 0, perCombo: 0, perHalfCombo: 1 },
    { flat: 2, perCombo: 1, perHalfCombo: 1 },
    { flat: 2, perCombo: 1, perHalfCombo: 0 },
  ],
  perfectClear: 7,
  burningClear: 200,
};

export interface ScoreTable extends AttackTable {
  perBubble: number;
  perDropped: number;
  bounceClear: number;
}

export const DEFAULT_SCORE: ScoreTable = {
  byExtraBubbles: [
    { flat: 30, perCombo: 10, perHalfCombo: 0 },
    { flat: 100, perCombo: 20, perHalfCombo: 0 },
    { flat: 250, perCombo: 30, perHalfCombo: 0 },
  ],
  perfectClear: 1000,
  burningClear: 200,
  perBubble: 10,
  perDropped: 20,
  bounceClear: 50,
};

export const LEVEL_BY = ['time', 'cleared'] as const;
export type LevelBy = (typeof LEVEL_BY)[number];

export interface Level {
  from: number;
  messiness: Messiness;
  garbageDelay: Ms;
  pushEvery: Ms | null;
  pushRows: number;
  aimLine: Percent;
  landing: Percent;
  scoreMultiplier: Percent;
}

const FIRST_LEVEL: Level = {
  from: 0,
  messiness: 'v1',
  garbageDelay: 1000,
  pushEvery: null,
  pushRows: 1,
  aimLine: 100,
  landing: 100,
  scoreMultiplier: 100,
};

export const MOD_IDS = [
  'noLanding',
  'noAimLine',
  'messy',
  'easy',
  'rush',
  'pressure',
  'noHold',
  'shortQueue',
] as const;
export type ModId = (typeof MOD_IDS)[number];

interface Mod {
  multiplier: Percent;
}

export interface ModTable {
  noLanding: Mod | null;
  noAimLine: Mod | null;
  messy: (Mod & { messiness: Messiness }) | null;
  easy: (Mod & { messiness: Messiness }) | null;
  rush: (Mod & { garbageDelay: Ms }) | null;
  pressure: (Mod & { pushEvery: Ms; pushRows: number }) | null;
  noHold: Mod | null;
  shortQueue: (Mod & { previewSize: number }) | null;
}

export const MOD_CONFLICTS: readonly (readonly [ModId, ModId])[] = [['messy', 'easy']];

const NO_MODS: ModTable = {
  noLanding: null,
  noAimLine: null,
  messy: null,
  easy: null,
  rush: null,
  pressure: null,
  noHold: null,
  shortQueue: null,
};

export const DEFAULT_MODS: { readonly [K in ModId]: NonNullable<ModTable[K]> } = {
  noLanding: { multiplier: 106 },
  noAimLine: { multiplier: 112 },
  messy: { multiplier: 115, messiness: 'worst' },
  easy: { multiplier: 60, messiness: 'clean' },
  rush: { multiplier: 110, garbageDelay: 500 },
  pressure: { multiplier: 120, pushEvery: 10_000, pushRows: 1 },
  noHold: { multiplier: 108 },
  shortQueue: { multiplier: 105, previewSize: 1 },
};

export interface BurningSettings {
  perBag: number;
  everyBags: number;
  fromBag: number;
}

export interface RainbowSettings {
  full: Tenths;
  byExtraBubbles: Tenths[];
  byCombo: Tenths[];
  perMiss: Tenths;
  fromRainbow: Percent;
  start: Tenths;
  carried: Percent;
}

export const DEFAULT_RAINBOW: RainbowSettings = {
  full: 200,
  byExtraBubbles: [10, 20, 30, 40],
  byCombo: [0, 10, 20, 30, 30, 50],
  perMiss: 5,
  fromRainbow: 100,
  start: 0,
  carried: 0,
};

export const HOLD = ['off', 'once', 'infinite'] as const;
export type Hold = (typeof HOLD)[number];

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

export type MessinessWeights = Record<Messiness, Percent>;

const ONLY_V1: MessinessWeights = { copyClean: 0, clean: 0, regular: 0, bad: 0, worst: 0, v1: 100 };

export interface GameSettings {
  rules: GameRules;
  previewSize: number;
  floating: Floating;
  prefillRows: number;
  prefillMessiness: MessinessWeights;
  refillRows: number;
  messiness: MessinessTable;
  attack: AttackTable;
  maxGarbageAtOnce: number;
  perfectClearRows: number;
  clearTarget: number | null;
  timeLimit: Ms | null;
  score: ScoreTable | null;
  hold: Hold;
  aimLength: Percent;
  landingBubble: Percent;
  burning: BurningSettings;
  rainbow: RainbowSettings | null;
  levelBy: LevelBy;
  levels: Level[];
  mods: ModTable;
  headStarts: Ms[];
}

export const SPRINT_SETTINGS: GameSettings = {
  rules: DEFAULT_RULES,
  previewSize: 5,
  floating: 'count',
  prefillRows: 7,
  prefillMessiness: ONLY_V1,
  refillRows: 2,
  messiness: DEFAULT_MESSINESS,
  attack: DEFAULT_ATTACK,
  maxGarbageAtOnce: 3,
  perfectClearRows: 0,
  clearTarget: 100,
  timeLimit: null,
  score: null,
  hold: 'once',
  aimLength: 50,
  landingBubble: 0,
  burning: { perBag: 1, everyBags: 1, fromBag: 1 },
  rainbow: DEFAULT_RAINBOW,
  levelBy: 'time',
  levels: [FIRST_LEVEL],
  mods: NO_MODS,
  headStarts: [],
};

export const VERSUS_SETTINGS: GameSettings = {
  ...SPRINT_SETTINGS,
  floating: 'drop',
  prefillMessiness: { copyClean: 60, clean: 10, regular: 10, bad: 10, worst: 10, v1: 0 },
  refillRows: 0,
  perfectClearRows: 1,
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
