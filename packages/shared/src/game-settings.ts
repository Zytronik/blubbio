import {
  FLOATING,
  MESSINESS,
  SPRINT_SETTINGS,
  type GameRules,
  type GameSettings,
} from '@blubbio/game';
import { GAME_MODES, type GameMode } from './games';
import { isOneOf, isRecord, isWholeIn } from './guards';
import { INPUT_GRACE_MS } from './match';

// What an admin may set for one mode on top of the general settings: any field, flat. Rules keys
// and the other keys of `GameSettings` don't share names.
export type GameSettingsOverrides = Partial<GameRules> & Partial<Omit<GameSettings, 'rules'>>;
export type SettingKey = keyof GameSettingsOverrides;

// The general settings every mode plays with, and each mode's own changes to them
export interface GameConfig {
  general: GameSettings;
  modes: Record<GameMode, GameSettingsOverrides>;
}

// One version of a mode's settings. A new one starts whenever a change reaches the mode; a
// sprint leaderboard is one version's, a season.
export interface ModeSettings {
  id: number;
  mode: GameMode;
  settings: GameSettings;
  since: string;
}

export interface AdminGameConfig {
  config: GameConfig;
  // The version each mode plays now
  current: ModeSettings[];
  savedAt: string | null;
  savedBy: string | null;
}

export const SETTING_GROUPS = ['Board', 'Bubbles', 'Rows', 'Garbage', 'Tables'] as const;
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
  | { kind: 'attack' };

type FieldSpec = SettingKind & { label: string; group: SettingGroup };
export type SettingField = FieldSpec & { key: SettingKey };

export const MESSINESS_LIMITS = { colors: { min: 1, max: 7 }, pairs: { min: 0, max: 8 } } as const;
export const ATTACK_LIMITS = {
  rules: { min: 1, max: 6 },
  rows: { min: 0, max: 20 },
  perfectClear: { min: 0, max: 30 },
} as const;
// Garbage must land later than a late input can still arrive, plus some of the player's lag.
export const MIN_VERSUS_GARBAGE_DELAY_MS = INPUT_GRACE_MS.max + 300;

// Every key once, in the order the admin page shows them. The limits keep the renderer and the
// engine in shapes they draw and play well: 7 colors is the palette.
const FIELDS: { readonly [K in SettingKey]-?: FieldSpec } = {
  columns: { label: 'Columns', group: 'Board', kind: 'whole', min: 4, max: 16 },
  rows: { label: 'Rows', group: 'Board', kind: 'whole', min: 8, max: 30 },
  deathRows: { label: 'Rows past the death line', group: 'Board', kind: 'whole', min: 1, max: 6 },
  colors: { label: 'Colors', group: 'Board', kind: 'whole', min: 3, max: 7 },
  clearSize: { label: 'Bubbles to clear', group: 'Board', kind: 'whole', min: 3, max: 6 },
  minAngle: { label: 'Lowest aim (°)', group: 'Board', kind: 'whole', min: 1, max: 89 },
  maxAngle: { label: 'Highest aim (°)', group: 'Board', kind: 'whole', min: 91, max: 179 },
  flightHitbox: {
    label: 'Flight hitbox (bubbles)',
    group: 'Board',
    kind: 'decimal',
    step: 0.05,
    min: 0.05,
    max: 1,
  },
  bagSize: { label: 'Bag size', group: 'Bubbles', kind: 'whole', min: 1, max: 50 },
  previewSize: { label: 'Bubbles in the preview', group: 'Bubbles', kind: 'whole', min: 0, max: 8 },
  prefillRows: { label: 'Rows at the start', group: 'Rows', kind: 'whole', min: 0, max: 29 },
  prefillMessiness: {
    label: 'Messiness at the start',
    group: 'Rows',
    kind: 'choice',
    options: MESSINESS,
  },
  refillRows: { label: 'Rows kept filled', group: 'Rows', kind: 'whole', min: 0, max: 30 },
  refillMessiness: {
    label: 'Messiness of refills',
    group: 'Rows',
    kind: 'choice',
    options: MESSINESS,
  },
  floating: { label: 'Dropped bubbles', group: 'Rows', kind: 'choice', options: FLOATING },
  clearTarget: {
    label: 'Bubbles to win',
    group: 'Rows',
    kind: 'wholeOrNone',
    none: 'No target',
    min: 1,
    max: 1000,
  },
  garbageMessiness: {
    label: 'Messiness of garbage',
    group: 'Garbage',
    kind: 'choice',
    options: MESSINESS,
  },
  garbageDelay: {
    label: 'Garbage delay (ms)',
    group: 'Garbage',
    kind: 'whole',
    min: 0,
    max: 10_000,
  },
  maxGarbageAtOnce: {
    label: 'Rows landing at once',
    group: 'Garbage',
    kind: 'whole',
    min: 1,
    max: 10,
  },
  messiness: { label: 'Messiness levels', group: 'Tables', kind: 'messiness' },
  attack: { label: 'Attack', group: 'Tables', kind: 'attack' },
};

export const SETTING_FIELDS: readonly SettingField[] = Object.entries(FIELDS).map(
  ([key, field]) => ({ ...field, key: key as SettingKey }),
);

const RULE_KEYS: readonly SettingKey[] = [
  'columns',
  'rows',
  'deathRows',
  'colors',
  'minAngle',
  'maxAngle',
  'flightHitbox',
  'bagSize',
  'clearSize',
] satisfies readonly (keyof GameRules)[];

export function settingValue(settings: GameSettings, key: SettingKey): unknown {
  return RULE_KEYS.includes(key)
    ? settings.rules[key as keyof GameRules]
    : settings[key as Exclude<SettingKey, keyof GameRules>];
}

function isRule([key]: [string, unknown]): boolean {
  return RULE_KEYS.includes(key as SettingKey);
}

// The general settings with the mode's overrides in place
export function resolveSettings(
  general: GameSettings,
  overrides: GameSettingsOverrides,
): GameSettings {
  const set = Object.entries(overrides).filter(([, value]) => value !== undefined);
  return {
    ...general,
    ...Object.fromEntries(set.filter((entry) => !isRule(entry))),
    rules: { ...general.rules, ...Object.fromEntries(set.filter(isRule)) },
  } as GameSettings;
}

export function withSetting(settings: GameSettings, key: SettingKey, value: unknown): GameSettings {
  return resolveSettings(settings, { [key]: value });
}

export function resolveMode(config: GameConfig, mode: GameMode): GameSettings {
  return resolveSettings(config.general, config.modes[mode]);
}

function rangeError(label: string, { min, max }: Range): string {
  return `${label} is a whole number from ${min} to ${max}.`;
}

function hasOnlyKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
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

function attackError(value: unknown): string | null {
  if (!isRecord(value) || !hasOnlyKeys(value, ['byExtraBubbles', 'perfectClear'])) {
    return 'The attack table is missing.';
  }
  const { byExtraBubbles: rules, perfectClear } = value;
  const count = ATTACK_LIMITS.rules;
  if (!Array.isArray(rules) || rules.length < count.min || rules.length > count.max) {
    return `The attack table has ${count.min} to ${count.max} rows.`;
  }
  const valid = rules.every(
    (rule: unknown) =>
      isRecord(rule) &&
      hasOnlyKeys(rule, ['flat', 'perCombo', 'perHalfCombo']) &&
      ['flat', 'perCombo', 'perHalfCombo'].every((part) =>
        isWholeIn(rule[part], ATTACK_LIMITS.rows),
      ),
  );
  if (!valid) return rangeError('Every attack value', ATTACK_LIMITS.rows);
  if (!isWholeIn(perfectClear, ATTACK_LIMITS.perfectClear)) {
    return rangeError('Rows for a perfect clear', ATTACK_LIMITS.perfectClear);
  }
  return null;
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
    case 'attack':
      return attackError(value);
  }
}

function unknownKeyError(value: Record<string, unknown>): string | null {
  const unknown = Object.keys(value).find((key) => !(key in FIELDS));
  return unknown === undefined ? null : `There is no setting "${unknown}".`;
}

// Every field when `all`, otherwise only those set
function fieldsError(value: Record<string, unknown>, all: boolean): string | null {
  const unknown = unknownKeyError(value);
  if (unknown !== null) return unknown;
  for (const field of SETTING_FIELDS) {
    if (!all && value[field.key] === undefined) continue;
    const error = settingError(field, value[field.key]);
    if (error !== null) return error;
  }
  return null;
}

// What has to hold between fields, and for the mode
function playableError(settings: GameSettings, mode: GameMode | null): string | null {
  const { rules } = settings;
  if (settings.prefillRows >= rules.rows) return 'Rows at the start must leave a row empty.';
  if (settings.refillRows > rules.rows) return 'Rows kept filled can be at most the rows.';
  const tooColorful = MESSINESS.find((level) => settings.messiness[level].colors > rules.colors);
  if (tooColorful) return `Messiness "${tooColorful}" uses more colors than the game has.`;
  if (mode === 'sprint' && settings.clearTarget === null) {
    return 'A sprint needs bubbles to win, or it never ends.';
  }
  if (mode === 'versus' && settings.garbageDelay < MIN_VERSUS_GARBAGE_DELAY_MS) {
    return `Versus needs a garbage delay of at least ${MIN_VERSUS_GARBAGE_DELAY_MS} ms for lag.`;
  }
  return null;
}

export function gameSettingsError(value: unknown, mode: GameMode | null = null): string | null {
  if (!isRecord(value) || !isRecord(value['rules'])) return 'The settings are missing.';
  const { rules, ...rest } = value;
  const flat = { ...rules, ...rest };
  return (
    unknownKeyError(flat) ??
    (Object.keys(flat).length === SETTING_FIELDS.length ? null : 'Some settings are missing.') ??
    fieldsError(flat, true) ??
    playableError(value as unknown as GameSettings, mode)
  );
}

const MODE_LABELS: Readonly<Record<GameMode, string>> = { sprint: 'Sprint', versus: 'Versus' };

export function gameConfigError(value: unknown): string | null {
  if (!isRecord(value) || !isRecord(value['modes'])) return 'The settings are missing.';
  const { general, modes } = value;
  const generalError = gameSettingsError(general);
  if (generalError !== null) return `General: ${generalError}`;
  if (!hasOnlyKeys(modes, GAME_MODES)) return 'There are only sprint and versus settings.';
  for (const mode of GAME_MODES) {
    const overrides = modes[mode];
    if (!isRecord(overrides)) return `${MODE_LABELS[mode]}: its settings are missing.`;
    const error =
      fieldsError(overrides, false) ??
      playableError(resolveSettings(general as GameSettings, overrides), mode);
    if (error !== null) return `${MODE_LABELS[mode]}: ${error}`;
  }
  return null;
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

// What the database starts with: the settings the game always had.
export const DEFAULT_GAME_CONFIG: GameConfig = {
  general: SPRINT_SETTINGS,
  modes: {
    sprint: {},
    versus: { floating: 'drop', refillRows: 0, clearTarget: null },
  },
};
