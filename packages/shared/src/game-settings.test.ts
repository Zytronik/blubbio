import { DEFAULT_MODS, DEFAULT_SCORE, SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import {
  MIN_VERSUS_GARBAGE_DELAY_MS,
  SETTING_FIELDS,
  chosenModsError,
  gameSettingsError,
  sameSettings,
  settingValue,
  withSetting,
} from './game-settings';

const HIGHSCORE = {
  ...SPRINT_SETTINGS,
  clearTarget: null,
  timeLimit: 120_000,
  score: DEFAULT_SCORE,
  mods: DEFAULT_MODS,
};

function levelsError(levels: unknown): string | null {
  return gameSettingsError({ ...SPRINT_SETTINGS, levels }, 'sprint');
}

describe('game settings', () => {
  it('accepts the settings the game always had', () => {
    expect(gameSettingsError(SPRINT_SETTINGS, 'sprint')).toBeNull();
    expect(gameSettingsError(VERSUS_SETTINGS, 'versus')).toBeNull();
  });

  it('lists every setting once', () => {
    const { rules, ...rest } = SPRINT_SETTINGS;
    expect(SETTING_FIELDS.map((field) => field.key).toSorted()).toEqual(
      Object.keys({ ...rules, ...rest }).toSorted(),
    );
  });

  it('sets rules and the others by their flat name', () => {
    const settings = withSetting(withSetting(SPRINT_SETTINGS, 'columns', 10), 'clearTarget', 80);
    expect(settings.rules.columns).toBe(10);
    expect(settingValue(settings, 'columns')).toBe(10);
    expect(settings.clearTarget).toBe(80);
    expect('columns' in settings).toBe(false);
  });

  it('refuses values out of range, unknown keys and missing ones', () => {
    expect(gameSettingsError({ ...SPRINT_SETTINGS, previewSize: 99 }, 'sprint')).toMatch('preview');
    expect(gameSettingsError({ ...SPRINT_SETTINGS, speed: 3 }, 'sprint')).toMatch('speed');
    const { levelBy: _, ...missing } = SPRINT_SETTINGS;
    expect(gameSettingsError(missing, 'sprint')).toMatch('missing');
    const rules = { ...SPRINT_SETTINGS.rules, colors: 8 };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, rules }, 'sprint')).toMatch('Colors');
  });

  it('checks the tables', () => {
    const attack = { byExtraBubbles: [], perfectClear: 7 };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, attack }, 'sprint')).toMatch('attack table');
    const messiness = { ...SPRINT_SETTINGS.messiness, clean: { colors: 4 } };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, messiness }, 'sprint')).toMatch('clean');
  });

  it('checks the levels', () => {
    const [first] = SPRINT_SETTINGS.levels;
    const levels = (...from: number[]): unknown => from.map((at) => ({ ...first, from: at }));
    expect(levelsError(levels(0, 30_000, 60_000))).toBeNull();
    expect(levelsError(levels())).toMatch('levels');
    expect(levelsError(levels(5000))).toMatch('starts at 0');
    expect(levelsError(levels(0, 60_000, 30_000))).toMatch('after the one before');
    expect(levelsError([{ ...first, pushEvery: 100 }])).toMatch('Pushing rows');
    expect(levelsError([{ ...first, messiness: 'awful' }])).toMatch('messiness');
    expect(levelsError([{ ...first, landing: 101 }])).toMatch('landing');
  });

  it('checks the points and the mods', () => {
    const scored = { ...SPRINT_SETTINGS, score: DEFAULT_SCORE, mods: DEFAULT_MODS };
    expect(gameSettingsError(scored, 'sprint')).toBeNull();
    const score = { ...DEFAULT_SCORE, perBubble: -1 };
    expect(gameSettingsError({ ...scored, score }, 'sprint')).toMatch('points');
    const mods = { ...DEFAULT_MODS, rush: { multiplier: 110 } };
    expect(gameSettingsError({ ...scored, mods }, 'sprint')).toMatch('rush');
    const { noHold: _, ...fewer } = DEFAULT_MODS;
    expect(gameSettingsError({ ...scored, mods: fewer }, 'sprint')).toMatch('noHold');
  });

  it('keeps each mode playable', () => {
    expect(gameSettingsError({ ...SPRINT_SETTINGS, clearTarget: null }, 'sprint')).toMatch(
      'never ends',
    );
    const [first] = VERSUS_SETTINGS.levels;
    const later = { ...first, from: 30_000, garbageDelay: MIN_VERSUS_GARBAGE_DELAY_MS - 1 };
    const laggy = { ...VERSUS_SETTINGS, levels: [first, later] };
    expect(gameSettingsError(laggy, 'versus')).toMatch('lag');
    const timed = { ...VERSUS_SETTINGS, timeLimit: 120_000 };
    expect(gameSettingsError(timed, 'versus')).toMatch('on time');
    expect(gameSettingsError({ ...SPRINT_SETTINGS, prefillRows: 15 }, 'sprint')).toMatch('empty');
    expect(gameSettingsError(HIGHSCORE, 'highscore')).toBeNull();
    const endless = { ...HIGHSCORE, timeLimit: null };
    expect(gameSettingsError(endless, 'highscore')).toMatch('never ends');
    expect(gameSettingsError({ ...HIGHSCORE, score: null }, 'highscore')).toMatch('points');
  });

  it('lets players choose only offered mods, once, and none in conflict', () => {
    expect(chosenModsError(HIGHSCORE, [])).toBeNull();
    expect(chosenModsError(HIGHSCORE, ['messy', 'noHold'])).toBeNull();
    expect(chosenModsError(SPRINT_SETTINGS, ['messy'])).toMatch('offered');
    expect(chosenModsError(HIGHSCORE, ['fast'])).toMatch('offered');
    expect(chosenModsError(HIGHSCORE, ['messy', 'messy'])).toMatch('once');
    expect(chosenModsError(HIGHSCORE, ['messy', 'easy'])).toMatch("don't go together");
    expect(chosenModsError(HIGHSCORE, 'messy')).toMatch('missing');
  });

  it('compares settings whatever the key order', () => {
    const { rules, ...rest } = SPRINT_SETTINGS;
    expect(sameSettings({ rules, ...rest }, { ...rest, rules })).toBe(true);
    expect(sameSettings(SPRINT_SETTINGS, VERSUS_SETTINGS)).toBe(false);
  });
});
