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
  regular: { colors: 5, pairs: 2 },
  bad: { colors: 6, pairs: 1 },
  worst: { colors: 7, pairs: 0 },
  v1: { colors: 7, pairs: 1 },
};

export const FLOATING = ['stay', 'drop', 'count'] as const;
export type Floating = (typeof FLOATING)[number];

// What a clear sends, by its size from `clearSize` (the last entry for anything bigger): `rows`,
// plus `perCombo` % of the combo before it, rounded down, at most `maxRows`. The rows come as messy as `messiness`,
// or `droppedMessiness` when the clear also dropped floating bubbles.
export interface AttackRow {
  rows: number;
  perCombo: number;
  maxRows: number;
  messiness: Messiness;
  droppedMessiness: Messiness;
}

export interface AttackTable {
  bySize: AttackRow[];
  // In place of `bySize` for a burning bubble's clear off a wall
  burningBySize: AttackRow[];
  // Rows a perfect clear adds
  perfectClear: number;
}

const attackRow = (
  rows: number,
  perCombo: number,
  maxRows: number,
  messiness: Messiness,
  droppedMessiness: Messiness,
): AttackRow => ({ rows, perCombo, maxRows, messiness, droppedMessiness });

// Bigger clears send cleaner rows, and dropping bubbles cleaner still.
export const DEFAULT_ATTACK: AttackTable = {
  bySize: [
    attackRow(0, 50, 4, 'bad', 'regular'),
    attackRow(1, 100, 5, 'bad', 'regular'),
    attackRow(2, 100, 6, 'regular', 'clean'),
    attackRow(2, 100, 6, 'regular', 'clean'),
    attackRow(3, 100, 7, 'regular', 'clean'),
    attackRow(3, 100, 7, 'clean', 'copyClean'),
    attackRow(4, 100, 8, 'clean', 'copyClean'),
    attackRow(4, 100, 8, 'clean', 'copyClean'),
    attackRow(5, 100, 9, 'clean', 'copyClean'),
    attackRow(5, 100, 9, 'copyClean', 'copyClean'),
    attackRow(6, 100, 10, 'copyClean', 'copyClean'),
    attackRow(6, 100, 10, 'copyClean', 'copyClean'),
    attackRow(7, 100, 11, 'copyClean', 'copyClean'),
    attackRow(8, 100, 12, 'copyClean', 'copyClean'),
  ],
  burningBySize: [
    attackRow(1, 100, 5, 'bad', 'regular'),
    attackRow(2, 200, 6, 'bad', 'regular'),
    attackRow(4, 200, 8, 'regular', 'clean'),
    attackRow(4, 200, 8, 'regular', 'clean'),
    attackRow(6, 200, 10, 'regular', 'clean'),
    attackRow(6, 200, 10, 'clean', 'copyClean'),
    attackRow(8, 200, 12, 'clean', 'copyClean'),
    attackRow(8, 200, 12, 'clean', 'copyClean'),
    attackRow(10, 200, 14, 'clean', 'copyClean'),
    attackRow(10, 200, 14, 'copyClean', 'copyClean'),
    attackRow(12, 200, 16, 'copyClean', 'copyClean'),
    attackRow(12, 200, 16, 'copyClean', 'copyClean'),
    attackRow(14, 200, 18, 'copyClean', 'copyClean'),
    attackRow(16, 200, 20, 'copyClean', 'copyClean'),
  ],
  perfectClear: 7,
};

// Points for a clear, by its size like the attack table: `points` plus `perCombo` points per
// combo before it
export interface PointsRow {
  points: number;
  perCombo: number;
}

// Plus points per bubble cleared and dropped, and for a clear made off a wall
export interface ScoreTable {
  bySize: PointsRow[];
  burningBySize: PointsRow[];
  perfectClear: number;
  perBubble: number;
  perDropped: number;
  bounceClear: number;
}

const BIG_CLEAR: PointsRow = { points: 250, perCombo: 30 };
const BURNING_BIG_CLEAR: PointsRow = { points: 500, perCombo: 60 };

export const DEFAULT_SCORE: ScoreTable = {
  bySize: [
    { points: 30, perCombo: 10 },
    { points: 100, perCombo: 20 },
    ...Array.from({ length: 12 }, () => BIG_CLEAR),
  ],
  burningBySize: [
    { points: 60, perCombo: 20 },
    { points: 200, perCombo: 40 },
    ...Array.from({ length: 12 }, () => BURNING_BIG_CLEAR),
  ],
  perfectClear: 1000,
  perBubble: 10,
  perDropped: 20,
  bounceClear: 50,
};

export const LEVEL_BY = ['time', 'cleared'] as const;
export type LevelBy = (typeof LEVEL_BY)[number];

// A stretch of the game, from `from` (ms of game time, or bubbles cleared and dropped, per
// `levelBy`) until the next level starts.
export interface Level {
  from: number;
  // Of the rows a board adds itself: refills, pushed rows and perfect clear rows
  messiness: Messiness;
  // ms before such a row lands
  garbageDelay: number;
  // `pushRows` rows pushed in every `pushEvery` ms; null: none
  pushEvery: number | null;
  pushRows: number;
  // How much of the aim line and of the landing bubble shows, in %. Levels by time fade them
  // towards the next level's.
  aimLine: number;
  landing: number;
  // % of the score table's points
  scoreMultiplier: number;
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

// Mods a player may turn on before a game, each worth `multiplier` % of the points.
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
  multiplier: number;
}

// The mods a mode offers; null: not offered
export interface ModTable {
  noLanding: Mod | null;
  noAimLine: Mod | null;
  messy: (Mod & { messiness: Messiness }) | null;
  easy: (Mod & { messiness: Messiness }) | null;
  rush: (Mod & { garbageDelay: number }) | null;
  pressure: (Mod & { pushEvery: number; pushRows: number }) | null;
  noHold: Mod | null;
  shortQueue: (Mod & { previewSize: number }) | null;
}

// Mods that can't be on together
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

// What a mod does once offered, before admins tune it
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

// `perBag` bubbles burn in bag `fromBag` (from 1) and every `everyBags`-th bag after it (0: none).
// A burning bubble that clears off a wall sends and scores by the tables' burning rows; it burns
// out when it lands.
export interface BurningSettings {
  perBag: number;
  everyBags: number;
  fromBag: number;
}

// The rainbow meter, in tenths. A clear fills it by its size and the combo after it (each list's
// last entry for anything bigger), a rainbow clear by `fromRainbow` % of that, a miss by
// `perMiss`. Full, it turns the current bubble into a rainbow. A round starts at `start` plus
// `carried` % of the meter the round before ended with.
export interface RainbowSettings {
  full: number;
  byExtraBubbles: number[];
  byCombo: number[];
  perMiss: number;
  fromRainbow: number;
  start: number;
  carried: number;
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

// Holding before the next shot: never, once, or as often as the player likes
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

// % of the prefilled rows of each messiness, adding up to 100
export type MessinessWeights = Record<Messiness, number>;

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
  // Garbage rows a player's own perfect clear queues on their board, so it never stays empty
  perfectClearRows: number;
  clearTarget: number | null;
  // ms; the game is won when it runs out
  timeLimit: number | null;
  // null: no points
  score: ScoreTable | null;
  hold: Hold;
  // % of the shot's path the aim line covers, fading out along it; only drawn, never played
  aimLength: number;
  // How much of the landing bubble shows, in % of what the level shows; only drawn, never played
  landingBubble: number;
  burning: BurningSettings;
  // null: no rainbow meter
  rainbow: RainbowSettings | null;
  levelBy: LevelBy;
  // The first from 0, in order
  levels: Level[];
  mods: ModTable;
  // Where on the levels (ms, each a level's start) a player may start a run; empty: only at 0
  headStarts: number[];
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

// What ranked started from; admins tune it since.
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
