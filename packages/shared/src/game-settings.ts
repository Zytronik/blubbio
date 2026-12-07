import {
  FLOATING,
  HOLD,
  LEVEL_BY,
  MESSINESS,
  MOD_CONFLICTS,
  MOD_IDS,
  type AttackTable,
  type BurningSettings,
  type GameRules,
  type GameSettings,
  type Level,
  type MessinessTable,
  type MessinessWeights,
  type ModId,
  type ModTable,
  type RainbowSettings,
  type ScoreTable,
  type SoloOptions,
  SPRINT_SETTINGS,
} from '@blubbio/game';
import type { GameMode, Variant } from './games';
import { type Parsed, isOneOf, isRecord, isWholeIn, parserFrom } from './guards';
import { INPUT_GRACE_MS } from './match';

// Every setting by one flat name: rules keys and the other keys of `GameSettings` don't share
// names.
export type SettingKey = keyof GameRules | Exclude<keyof GameSettings, 'rules'>;

// One version of a mode variant's settings, which admins edit. A save that changes them starts a
// new one; a solo leaderboard is one version's, a season. `savedBy`: a username, null for the
// first.
export interface ModeSettings {
  id: number;
  mode: GameMode;
  variant: Variant;
  settings: GameSettings;
  since: string;
  savedBy: string | null;
}

export interface GameSettingsUpdate {
  settings: GameSettings;
}

export const SETTING_GROUPS = [
  'Board',
  'Bubbles',
  'Rows',
  'Levels',
  'Garbage',
  'Score',
  'Mods',
] as const;
export type SettingGroup = (typeof SETTING_GROUPS)[number];

interface Range {
  min: number;
  max: number;
}

export type SettingKind =
  | ({ kind: 'whole' } & Range)
  | ({ kind: 'decimal'; step: number } & Range)
  // null: none (no clear target, so the game never ends by clearing)
  | ({ kind: 'wholeOrNone'; none: string } & Range)
  | { kind: 'choice'; options: readonly string[] }
  | { kind: 'messiness' }
  | { kind: 'weights' }
  | { kind: 'attack' }
  | { kind: 'levels' }
  | { kind: 'startList' }
  | { kind: 'burning' }
  | { kind: 'rainbow' }
  | { kind: 'score' }
  | { kind: 'mods' };

// Each kind with the value it edits
export type SettingEntry =
  | { kind: 'whole'; value: number }
  | { kind: 'decimal'; value: number }
  | { kind: 'wholeOrNone'; value: number | null }
  | { kind: 'choice'; value: string }
  | { kind: 'messiness'; value: MessinessTable }
  | { kind: 'weights'; value: MessinessWeights }
  | { kind: 'attack'; value: AttackTable }
  | { kind: 'levels'; value: Level[] }
  | { kind: 'startList'; value: number[] }
  | { kind: 'burning'; value: BurningSettings }
  | { kind: 'rainbow'; value: RainbowSettings | null }
  | { kind: 'score'; value: ScoreTable | null }
  | { kind: 'mods'; value: ModTable };

type SettingValueOf<K extends SettingKey> = K extends keyof GameRules
  ? GameRules[K]
  : GameSettings[Exclude<K, keyof GameRules>];

// The kinds whose value can hold a key's value: FIELDS may only give a key one of them.
type KindsFor<V> = SettingEntry extends infer E
  ? E extends { kind: infer K; value: infer W }
    ? [V] extends [W]
      ? K
      : never
    : never
  : never;

// Where a setting is set: once for every mode (`global`), per mode variant (`mode`), only in
// lobbies (`lobby`, admin modes play the default) or nowhere (`fixed`).
export const SETTING_SCOPES = ['global', 'mode', 'lobby', 'fixed'] as const;
export type SettingScope = (typeof SETTING_SCOPES)[number];

// `modes`: the only modes that use it, and whose admin page shows it; every mode when left out
type FieldSpec = SettingKind & {
  label: string;
  group: SettingGroup;
  scope: SettingScope;
  modes?: readonly GameMode[];
};
export type SettingField = FieldSpec & { key: SettingKey };

const MESSINESS_LIMITS = { colors: { min: 1, max: 7 }, pairs: { min: 0, max: 8 } } as const;
export const ATTACK_LIMITS = {
  // Clear sizes in each list, the last for anything bigger
  sizes: { min: 1, max: 20 },
  rows: { min: 0, max: 30 },
  // % of the combo
  perCombo: { min: 0, max: 1000 },
  perfectClear: { min: 0, max: 30 },
  maxRows: { min: 0, max: 30 },
} as const;
export const LEVEL_LIMITS = {
  levels: { min: 1, max: 100 },
  // ms, or bubbles
  from: { min: 0, max: 3_600_000 },
  garbageDelay: { min: 0, max: 10_000 },
  pushEvery: { min: 500, max: 600_000 },
  pushRows: { min: 1, max: 10 },
  // aim line and landing bubble
  shown: { min: 0, max: 100 },
  scoreMultiplier: { min: 0, max: 1000 },
} as const;
// `at`: ms into the levels
export const HEAD_START_LIMITS = {
  starts: { min: 0, max: 10 },
  at: { min: 1, max: LEVEL_LIMITS.from.max },
} as const;
export const BURNING_LIMITS = {
  perBag: { min: 0, max: 10 },
  everyBags: { min: 1, max: 20 },
  fromBag: { min: 1, max: 100 },
} as const;
// In tenths of the meter; `start` also at most `full`
export const RAINBOW_LIMITS = {
  full: { min: 10, max: 1000 },
  fill: { min: 0, max: 1000 },
  entries: { min: 1, max: 12 },
  percent: { min: 0, max: 100 },
} as const;
export const SCORE_LIMITS = { points: { min: 0, max: 100_000 } } as const;
export const MOD_LIMITS = { multiplier: { min: 0, max: 1000 } } as const;
export const PREVIEW_LIMITS = { min: 0, max: 8 } as const;
// Garbage must land later than a late input can still arrive, plus some of the player's lag.
export const MIN_VERSUS_GARBAGE_DELAY_MS = INPUT_GRACE_MS.max + 300;

// Every key once, in the order the admin page shows them. The limits keep the renderer and the
// engine in shapes they draw and play well: 7 colors is the palette.
const FIELDS: { readonly [K in SettingKey]-?: FieldSpec & { kind: KindsFor<SettingValueOf<K>> } } =
  {
    columns: { label: 'Columns', group: 'Board', scope: 'lobby', kind: 'whole', min: 4, max: 16 },
    rows: { label: 'Rows', group: 'Board', scope: 'lobby', kind: 'whole', min: 8, max: 30 },
    deathRows: {
      label: 'Rows past the death line',
      group: 'Board',
      scope: 'lobby',
      kind: 'whole',
      min: 1,
      max: 6,
    },
    colors: { label: 'Colors', group: 'Board', scope: 'lobby', kind: 'whole', min: 3, max: 7 },
    clearSize: {
      label: 'Bubbles to clear',
      group: 'Board',
      scope: 'lobby',
      kind: 'whole',
      min: 3,
      max: 6,
    },
    minAngle: {
      label: 'Lowest aim (°)',
      group: 'Board',
      scope: 'fixed',
      kind: 'whole',
      min: 1,
      max: 89,
    },
    maxAngle: {
      label: 'Highest aim (°)',
      group: 'Board',
      scope: 'fixed',
      kind: 'whole',
      min: 91,
      max: 179,
    },
    flightHitbox: {
      label: 'Flight hitbox (bubbles)',
      group: 'Bubbles',
      scope: 'lobby',
      kind: 'decimal',
      step: 0.05,
      min: 0.05,
      max: 1,
    },
    bagSize: {
      label: 'Bag size',
      group: 'Bubbles',
      scope: 'global',
      kind: 'whole',
      min: 1,
      max: 50,
    },
    previewSize: {
      label: 'Bubbles in the preview',
      group: 'Bubbles',
      scope: 'global',
      kind: 'whole',
      ...PREVIEW_LIMITS,
    },
    hold: { label: 'Hold', group: 'Bubbles', scope: 'global', kind: 'choice', options: HOLD },
    aimLength: {
      label: 'Aim line length (% of the path)',
      group: 'Bubbles',
      scope: 'global',
      kind: 'whole',
      min: 1,
      max: 100,
    },
    landingBubble: {
      label: 'Landing bubble shown (%)',
      group: 'Bubbles',
      scope: 'lobby',
      kind: 'whole',
      min: 0,
      max: 100,
    },
    burning: { label: 'Burning bubbles', group: 'Bubbles', scope: 'global', kind: 'burning' },
    rainbow: { label: 'Rainbow meter', group: 'Bubbles', scope: 'global', kind: 'rainbow' },
    prefillRows: {
      label: 'Prefilled rows',
      group: 'Rows',
      scope: 'mode',
      kind: 'whole',
      min: 0,
      max: 29,
    },
    prefillMessiness: {
      label: 'Messiness at the start (% of rows)',
      group: 'Rows',
      scope: 'mode',
      kind: 'weights',
    },
    refillRows: {
      label: 'Rows kept filled',
      group: 'Rows',
      scope: 'mode',
      kind: 'whole',
      min: 0,
      max: 30,
      modes: ['sprint', 'highscore'],
    },
    floating: {
      label: 'Dropped bubbles',
      group: 'Rows',
      scope: 'mode',
      kind: 'choice',
      options: FLOATING,
    },
    clearTarget: {
      label: 'Bubbles to win',
      group: 'Rows',
      scope: 'mode',
      kind: 'wholeOrNone',
      none: 'No target',
      min: 1,
      max: 1000,
      modes: ['sprint'],
    },
    levelBy: {
      label: 'Levels go up by',
      group: 'Levels',
      scope: 'mode',
      kind: 'choice',
      options: LEVEL_BY,
    },
    levels: { label: 'Levels', group: 'Levels', scope: 'mode', kind: 'levels' },
    headStarts: {
      label: 'Head starts (ms)',
      group: 'Levels',
      scope: 'mode',
      kind: 'startList',
      modes: ['survival'],
    },
    maxGarbageAtOnce: {
      label: 'Rows landing at once',
      group: 'Garbage',
      scope: 'mode',
      kind: 'whole',
      min: 1,
      max: 10,
      modes: ['versus'],
    },
    perfectClearRows: {
      label: 'Rows refilled after a perfect clear',
      group: 'Garbage',
      scope: 'mode',
      kind: 'whole',
      min: 0,
      max: 5,
      modes: ['versus'],
    },
    messiness: { label: 'Messiness levels', group: 'Garbage', scope: 'fixed', kind: 'messiness' },
    attack: { label: 'Attack', group: 'Garbage', scope: 'mode', kind: 'attack', modes: ['versus'] },
    timeLimit: {
      label: 'Time limit (ms)',
      group: 'Score',
      scope: 'mode',
      kind: 'wholeOrNone',
      none: 'No time limit',
      min: 5_000,
      max: 3_600_000,
      modes: ['highscore'],
    },
    score: { label: 'Points', group: 'Score', scope: 'mode', kind: 'score', modes: ['highscore'] },
    mods: { label: 'Mods', group: 'Mods', scope: 'mode', kind: 'mods', modes: ['highscore'] },
  };

export const SETTING_FIELDS: readonly SettingField[] = Object.entries(FIELDS).map(
  ([key, field]) => ({ ...field, key: key as SettingKey }),
);

export function usesSetting(field: SettingField, mode: GameMode): boolean {
  return field.modes?.includes(mode) ?? true;
}

const RULE_KEYS: ReadonlySet<string> = new Set(Object.keys(SPRINT_SETTINGS.rules));

function holderOf(settings: object, key: SettingKey): unknown {
  if (!RULE_KEYS.has(key)) return settings;
  return 'rules' in settings ? settings.rules : undefined;
}

// Of settings, or of a body not parsed yet
export function settingValue(settings: object, key: SettingKey): unknown {
  const holder = holderOf(settings, key);
  return isRecord(holder) ? holder[key] : undefined;
}

// FIELDS gives every key a kind its value fits, so the pair is sound.
export function settingEntry(settings: GameSettings, field: SettingField): SettingEntry {
  return { kind: field.kind, value: settingValue(settings, field.key) } as SettingEntry;
}

export function withSetting(settings: GameSettings, key: SettingKey, value: unknown): GameSettings {
  if (RULE_KEYS.has(key)) return { ...settings, rules: { ...settings.rules, [key]: value } };
  return { ...settings, [key]: value };
}

function rangeError(label: string, { min, max }: Range): string {
  return `${label} is a whole number from ${min} to ${max}.`;
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

function weightsError(value: unknown): string | null {
  if (!isRecord(value) || !hasOnlyKeys(value, MESSINESS))
    return 'The messiness weights are missing.';
  const wrong = MESSINESS.find((level) => !isWholeIn(value[level], { min: 0, max: 100 }));
  if (wrong !== undefined) return `The weight of ${wrong} is a whole number from 0 to 100.`;
  const total = MESSINESS.reduce((sum, level) => sum + Number(value[level]), 0);
  return total === 100 ? null : `The messiness weights add up to ${total}%, not 100%.`;
}

function messinessError(value: unknown): string | null {
  if (!isRecord(value) || !hasOnlyKeys(value, MESSINESS)) return 'Messiness levels are missing.';
  for (const level of MESSINESS) {
    const entry = value[level];
    if (!isRecord(entry) || !hasOnlyKeys(entry, ['colors', 'pairs'])) {
      return `Messiness "${level}" is missing.`;
    }
    if (!isWholeIn(entry['colors'], MESSINESS_LIMITS.colors)) {
      return rangeError(`Colors of "${level}"`, MESSINESS_LIMITS.colors);
    }
    if (!isWholeIn(entry['pairs'], MESSINESS_LIMITS.pairs)) {
      return rangeError(`Pairs of "${level}"`, MESSINESS_LIMITS.pairs);
    }
  }
  return null;
}

// A list by clear size, as the attack and points tables have two of
function bySizeError(
  value: unknown,
  name: string,
  isRow: (row: Record<string, unknown>) => boolean,
): string | null {
  const { sizes } = ATTACK_LIMITS;
  if (!Array.isArray(value) || value.length < sizes.min || value.length > sizes.max) {
    return `The ${name} has ${sizes.min} to ${sizes.max} clear sizes.`;
  }
  return value.every((row: unknown) => isRecord(row) && isRow(row))
    ? null
    : `A row of the ${name} is out of range.`;
}

function isAttackRow(row: Record<string, unknown>): boolean {
  return (
    hasOnlyKeys(row, ['rows', 'perCombo', 'messiness', 'droppedMessiness']) &&
    isWholeIn(row['rows'], ATTACK_LIMITS.rows) &&
    isWholeIn(row['perCombo'], ATTACK_LIMITS.perCombo) &&
    isOneOf(MESSINESS, row['messiness']) &&
    isOneOf(MESSINESS, row['droppedMessiness'])
  );
}

function isPointsRow(row: Record<string, unknown>): boolean {
  const { points } = SCORE_LIMITS;
  return (
    hasOnlyKeys(row, ['points', 'perCombo']) &&
    isWholeIn(row['points'], points) &&
    isWholeIn(row['perCombo'], points)
  );
}

function attackError(value: unknown): string | null {
  if (
    !isRecord(value) ||
    !hasOnlyKeys(value, ['bySize', 'burningBySize', 'perfectClear', 'maxRows'])
  ) {
    return 'The attack table is missing.';
  }
  return (
    bySizeError(value['bySize'], 'attack table', isAttackRow) ??
    bySizeError(value['burningBySize'], 'burning attack table', isAttackRow) ??
    (isWholeIn(value['perfectClear'], ATTACK_LIMITS.perfectClear)
      ? null
      : rangeError('The rows for a perfect clear', ATTACK_LIMITS.perfectClear)) ??
    (isWholeIn(value['maxRows'], ATTACK_LIMITS.maxRows)
      ? null
      : rangeError('The most rows a clear sends', ATTACK_LIMITS.maxRows))
  );
}

const SCORE_KEYS = [
  'bySize',
  'burningBySize',
  'perfectClear',
  'perBubble',
  'perDropped',
  'bounceClear',
];

function scoreError(value: unknown): string | null {
  if (value === null) return null;
  if (!isRecord(value) || !hasOnlyKeys(value, SCORE_KEYS)) return 'The points table is missing.';
  const { points } = SCORE_LIMITS;
  const extra = ['perfectClear', 'perBubble', 'perDropped', 'bounceClear'].find(
    (key) => !isWholeIn(value[key], points),
  );
  if (extra !== undefined) return rangeError('Every points value', points);
  return (
    bySizeError(value['bySize'], 'points table', isPointsRow) ??
    bySizeError(value['burningBySize'], 'burning points table', isPointsRow)
  );
}

const LEVEL_KEYS = [
  'from',
  'messiness',
  'garbageDelay',
  'pushEvery',
  'pushRows',
  'aimLine',
  'landing',
  'scoreMultiplier',
];

function levelError(value: unknown, number: number): string | null {
  const name = `Level ${number}`;
  if (!isRecord(value) || !hasOnlyKeys(value, LEVEL_KEYS)) return `${name} is missing.`;
  const limits = LEVEL_LIMITS;
  const checks: [unknown, Range, string][] = [
    [value['from'], limits.from, 'starts at'],
    [value['garbageDelay'], limits.garbageDelay, 'garbage delay'],
    [value['pushRows'], limits.pushRows, 'rows pushed'],
    [value['aimLine'], limits.shown, 'aim line'],
    [value['landing'], limits.shown, 'landing bubble'],
    [value['scoreMultiplier'], limits.scoreMultiplier, 'points'],
  ];
  const wrong = checks.find(([entry, range]) => !isWholeIn(entry, range));
  if (wrong) return rangeError(`The ${wrong[2]} of ${name.toLowerCase()}`, wrong[1]);
  if (!isOneOf(MESSINESS, value['messiness'])) {
    return `Choose a messiness for ${name.toLowerCase()}.`;
  }
  const { pushEvery } = value;
  if (pushEvery !== null && !isWholeIn(pushEvery, limits.pushEvery)) {
    return rangeError(`Pushing rows on ${name.toLowerCase()}`, limits.pushEvery);
  }
  return null;
}

function levelsError(value: unknown): string | null {
  const count = LEVEL_LIMITS.levels;
  if (!Array.isArray(value) || value.length < count.min || value.length > count.max) {
    return `There are ${count.min} to ${count.max} levels.`;
  }
  const levels: unknown[] = value;
  for (const [index, level] of levels.entries()) {
    const error = levelError(level, index + 1);
    if (error !== null) return error;
  }
  const starts = levels.map((level) => (level as { from: number }).from);
  if (starts[0] !== 0) return 'The first level starts at 0.';
  if (starts.some((from, index) => index > 0 && from <= (starts[index - 1] ?? 0))) {
    return 'Each level starts after the one before.';
  }
  return null;
}

function headStartsError(value: unknown): string | null {
  const { starts, at } = HEAD_START_LIMITS;
  if (!Array.isArray(value) || value.length > starts.max) {
    return `There are at most ${starts.max} head starts.`;
  }
  const list: unknown[] = value;
  if (!list.every((start) => isWholeIn(start, at))) return rangeError('Every head start', at);
  if (list.some((start, index) => index > 0 && (start as number) <= (list[index - 1] as number))) {
    return 'Each head start comes after the one before.';
  }
  return null;
}

const BURNING_NAMES: Readonly<Record<keyof typeof BURNING_LIMITS, string>> = {
  perBag: 'Burning bubbles per bag',
  everyBags: 'The bags from one burning bag to the next',
  fromBag: 'The first burning bag',
};

function burningError(value: unknown): string | null {
  const keys = Object.keys(BURNING_LIMITS) as (keyof typeof BURNING_LIMITS)[];
  if (!isRecord(value) || !hasOnlyKeys(value, keys)) return 'The burning bubbles are missing.';
  const wrong = keys.find((key) => !isWholeIn(value[key], BURNING_LIMITS[key]));
  return wrong === undefined ? null : rangeError(BURNING_NAMES[wrong], BURNING_LIMITS[wrong]);
}

const RAINBOW_KEYS = [
  'full',
  'byExtraBubbles',
  'byCombo',
  'perMiss',
  'fromRainbow',
  'start',
  'carried',
] as const;

function rainbowError(value: unknown): string | null {
  if (value === null) return null;
  if (!isRecord(value) || !hasOnlyKeys(value, RAINBOW_KEYS)) return 'The rainbow meter is missing.';
  const { full, fill, entries, percent } = RAINBOW_LIMITS;
  if (!isWholeIn(value['full'], full)) return rangeError('A full rainbow meter', full);
  for (const key of ['byExtraBubbles', 'byCombo'] as const) {
    const list = value[key];
    if (!Array.isArray(list) || list.length < entries.min || list.length > entries.max) {
      return `The rainbow meter's fills take ${entries.min} to ${entries.max} values.`;
    }
    if (!list.every((entry: unknown) => isWholeIn(entry, fill))) {
      return rangeError('Every rainbow fill', fill);
    }
  }
  if (!isWholeIn(value['perMiss'], fill)) return rangeError('The rainbow fill for a miss', fill);
  if (!isWholeIn(value['fromRainbow'], percent) || !isWholeIn(value['carried'], percent)) {
    return rangeError('Every rainbow %', percent);
  }
  const start = { min: 0, max: value['full'] as number };
  return isWholeIn(value['start'], start)
    ? null
    : rangeError('The rainbow meter at the start', start);
}

const isMessiness = (value: unknown): boolean => isOneOf(MESSINESS, value);
const wholeIn =
  (range: Range) =>
  (value: unknown): boolean =>
    isWholeIn(value, range);

// What each mod needs besides its multiplier
const MOD_PARAMS: Readonly<Record<ModId, Readonly<Record<string, (value: unknown) => boolean>>>> = {
  noLanding: {},
  noAimLine: {},
  messy: { messiness: isMessiness },
  easy: { messiness: isMessiness },
  rush: { garbageDelay: wholeIn(LEVEL_LIMITS.garbageDelay) },
  pressure: {
    pushEvery: wholeIn(LEVEL_LIMITS.pushEvery),
    pushRows: wholeIn(LEVEL_LIMITS.pushRows),
  },
  noHold: {},
  shortQueue: { previewSize: wholeIn(PREVIEW_LIMITS) },
};

function modsError(value: unknown): string | null {
  if (!isRecord(value) || !hasOnlyKeys(value, MOD_IDS)) return 'The mods are missing.';
  for (const id of MOD_IDS) {
    const mod = value[id];
    if (mod === null) continue;
    const params = Object.entries(MOD_PARAMS[id]);
    if (!isRecord(mod) || !hasOnlyKeys(mod, ['multiplier', ...params.map(([key]) => key)])) {
      return `The mod "${id}" is missing.`;
    }
    if (!isWholeIn(mod['multiplier'], MOD_LIMITS.multiplier)) {
      return rangeError(`The points of "${id}"`, MOD_LIMITS.multiplier);
    }
    if (!params.every(([key, valid]) => valid(mod[key]))) {
      return `A value of the mod "${id}" is out of range.`;
    }
  }
  return null;
}

export const MOD_NAMES: Readonly<Record<ModId, string>> = {
  noLanding: 'No landing',
  noAimLine: 'No aim line',
  messy: 'Messy',
  easy: 'Easy',
  rush: 'Rush',
  pressure: 'Pressure',
  noHold: 'No hold',
  shortQueue: 'Short queue',
};

// Null when a player may play with these options: mods offered, each once and none in conflict,
// and a head start offered, or none
export function chosenOptionsError(
  settings: GameSettings,
  { mods, headStart }: Record<keyof SoloOptions, unknown>,
): string | null {
  if (headStart !== 0 && !settings.headStarts.includes(headStart as number)) {
    return "This head start isn't offered.";
  }
  if (!Array.isArray(mods)) return 'The mods are missing.';
  const chosen: unknown[] = mods;
  if (chosen.some((mod) => !isOneOf(MOD_IDS, mod) || settings.mods[mod] === null)) {
    return "One of these mods isn't offered.";
  }
  if (new Set(chosen).size !== chosen.length) return 'Each mod counts once.';
  const conflict = MOD_CONFLICTS.find(([a, b]) => chosen.includes(a) && chosen.includes(b));
  return conflict
    ? `${MOD_NAMES[conflict[0]]} and ${MOD_NAMES[conflict[1]]} don't go together.`
    : null;
}

export function settingError(field: SettingField, value: unknown): string | null {
  switch (field.kind) {
    case 'whole':
      return isWholeIn(value, field) ? null : rangeError(field.label, field);
    case 'decimal':
      return typeof value === 'number' && value >= field.min && value <= field.max
        ? null
        : `${field.label} is a number from ${field.min} to ${field.max}.`;
    case 'wholeOrNone':
      return value === null || isWholeIn(value, field) ? null : rangeError(field.label, field);
    case 'choice':
      return isOneOf(field.options, value) ? null : `Choose one of the options for ${field.label}.`;
    case 'messiness':
      return messinessError(value);
    case 'weights':
      return weightsError(value);
    case 'attack':
      return attackError(value);
    case 'levels':
      return levelsError(value);
    case 'startList':
      return headStartsError(value);
    case 'burning':
      return burningError(value);
    case 'rainbow':
      return rainbowError(value);
    case 'score':
      return scoreError(value);
    case 'mods':
      return modsError(value);
  }
}

function unknownKeyError(value: Record<string, unknown>): string | null {
  const unknown = Object.keys(value).find((key) => !(key in FIELDS));
  return unknown === undefined ? null : `There is no setting "${unknown}".`;
}

function fieldsError(value: Record<string, unknown>): string | null {
  for (const field of SETTING_FIELDS) {
    const error = settingError(field, value[field.key]);
    if (error !== null) return error;
  }
  return null;
}

type Check = (settings: GameSettings) => string | null;

// What each mode needs to end, and to play fair over the network
const MODE_NEEDS: Readonly<Record<GameMode, Check>> = {
  sprint: (settings) =>
    settings.clearTarget === null ? 'A sprint needs bubbles to win, or it never ends.' : null,
  highscore: (settings) => {
    if (settings.timeLimit === null) return 'A highscore run needs a time limit, or it never ends.';
    return settings.score === null ? 'A highscore run needs points.' : null;
  },
  survival: (settings) => {
    if (settings.timeLimit !== null || settings.clearTarget !== null) {
      return 'A survival run ends by dying, never on time or bubbles cleared.';
    }
    return settings.levels.at(-1)?.pushEvery === null
      ? 'The last level of survival pushes rows, or a run never ends.'
      : null;
  },
  versus: (settings) => {
    if (settings.levels.some((level) => level.garbageDelay < MIN_VERSUS_GARBAGE_DELAY_MS)) {
      return `Versus needs a garbage delay of at least ${MIN_VERSUS_GARBAGE_DELAY_MS} ms for lag.`;
    }
    return settings.timeLimit === null
      ? null
      : 'A versus round ends when a player tops out, never on time.';
  },
};

// What has to hold between fields in every mode
function consistencyError(settings: GameSettings): string | null {
  const { rules } = settings;
  if (settings.prefillRows >= rules.rows) return 'Rows at the start must leave a row empty.';
  if (settings.refillRows > rules.rows) return 'Rows kept filled can be at most the rows.';
  if (settings.burning.perBag > rules.bagSize) {
    return 'Burning bubbles per bag can be at most the bag size.';
  }
  if (settings.headStarts.length > 0 && settings.levelBy !== 'time') {
    return 'Head starts need levels by time.';
  }
  const starts = settings.levels.map((level) => level.from);
  const between = settings.headStarts.find((at) => !starts.includes(at));
  return between === undefined ? null : `The head start at ${between} ms doesn't begin a level.`;
}

// Fixed settings, and in admin modes the lobby-only ones, keep their default.
function scopeError(settings: GameSettings, place: SettingsPlace): string | null {
  const kept = SETTING_FIELDS.find(
    (field) =>
      (field.scope === 'fixed' || (field.scope === 'lobby' && place === 'admin')) &&
      canonical(settingValue(settings, field.key)) !==
        canonical(settingValue(SPRINT_SETTINGS, field.key)),
  );
  if (!kept) return null;
  return kept.scope === 'fixed'
    ? `${kept.label} can't be changed.`
    : `${kept.label} is only changed in lobbies.`;
}

// Admins tune the modes; a lobby's host may also change the lobby-only settings.
export type SettingsPlace = 'admin' | 'lobby';

// Every setting there, each within its limits
function fieldsShapeError(value: unknown): string | null {
  if (!isRecord(value) || !isRecord(value['rules'])) return 'The settings are missing.';
  const { rules, ...rest } = value;
  const flat = { ...rules, ...rest };
  const unknownKey = unknownKeyError(flat);
  if (unknownKey !== null) return unknownKey;
  if (Object.keys(flat).length !== SETTING_FIELDS.length) return 'Some settings are missing.';
  return fieldsError(flat);
}

const parseFields = parserFrom<GameSettings>(fieldsShapeError);

export function parseGameSettings(
  value: unknown,
  mode: GameMode,
  place: SettingsPlace = 'admin',
): Parsed<GameSettings> {
  const parsed = parseFields(value);
  if (!parsed.ok) return parsed;
  const error =
    scopeError(parsed.value, place) ??
    consistencyError(parsed.value) ??
    MODE_NEEDS[mode](parsed.value);
  return error === null ? parsed : { ok: false, error };
}

export function gameSettingsError(
  value: unknown,
  mode: GameMode,
  place: SettingsPlace = 'admin',
): string | null {
  const parsed = parseGameSettings(value, mode, place);
  return parsed.ok ? null : parsed.error;
}

// `settings` with every global setting taken from `from`
export function withGlobalSettings(settings: GameSettings, from: object): GameSettings {
  return SETTING_FIELDS.filter((field) => field.scope === 'global').reduce(
    (merged, field) => withSetting(merged, field.key, settingValue(from, field.key)),
    settings,
  );
}

export type GlobalSave =
  { ok: true; value: ModeSettings[] } | { ok: false; error: string; variant: ModeSettings };

// Every variant with these global settings, unless one of them can't play with them
export function withGlobalEverywhere(global: unknown, all: readonly ModeSettings[]): GlobalSave {
  const value: ModeSettings[] = [];
  for (const variant of all) {
    const merged = isRecord(global) ? withGlobalSettings(variant.settings, global) : global;
    const parsed = parseGameSettings(merged, variant.mode);
    if (!parsed.ok) return { ok: false, error: parsed.error, variant };
    value.push({ ...variant, settings: parsed.value });
  }
  return { ok: true, value };
}

// JSON with sorted keys, so equal settings read the same whatever order their keys came in
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (!isRecord(value)) return JSON.stringify(value);
  const keys = Object.keys(value).toSorted();
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
}

export function sameSettings(a: GameSettings, b: GameSettings): boolean {
  return canonical(a) === canonical(b);
}
