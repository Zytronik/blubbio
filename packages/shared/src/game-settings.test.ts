import { SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_GAME_CONFIG,
  MIN_VERSUS_GARBAGE_DELAY_MS,
  SETTING_FIELDS,
  gameConfigError,
  gameSettingsError,
  resolveMode,
  resolveSettings,
  sameSettings,
} from './game-settings';

describe('game settings', () => {
  it('starts with the settings the game always had', () => {
    expect(resolveMode(DEFAULT_GAME_CONFIG, 'sprint')).toEqual(SPRINT_SETTINGS);
    expect(resolveMode(DEFAULT_GAME_CONFIG, 'versus')).toEqual(VERSUS_SETTINGS);
    expect(gameConfigError(DEFAULT_GAME_CONFIG)).toBeNull();
  });

  it('lists every setting once', () => {
    const { rules, ...rest } = SPRINT_SETTINGS;
    expect(SETTING_FIELDS.map((field) => field.key).toSorted()).toEqual(
      Object.keys({ ...rules, ...rest }).toSorted(),
    );
  });

  it('puts overrides over the general settings, rules included', () => {
    const settings = resolveSettings(SPRINT_SETTINGS, { columns: 10, clearTarget: 80 });
    expect(settings.rules.columns).toBe(10);
    expect(settings.rules.rows).toBe(SPRINT_SETTINGS.rules.rows);
    expect(settings.clearTarget).toBe(80);
    expect('columns' in settings).toBe(false);
  });

  it('refuses values out of range, unknown keys and missing ones', () => {
    expect(gameSettingsError({ ...SPRINT_SETTINGS, previewSize: 99 })).toMatch('preview');
    expect(gameSettingsError({ ...SPRINT_SETTINGS, speed: 3 })).toMatch('speed');
    const { garbageDelay: _, ...missing } = SPRINT_SETTINGS;
    expect(gameSettingsError(missing)).toMatch('missing');
    const rules = { ...SPRINT_SETTINGS.rules, colors: 8 };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, rules })).toMatch('Colors');
  });

  it('checks the tables', () => {
    const attack = { byExtraBubbles: [], perfectClear: 7 };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, attack })).toMatch('attack table');
    const messiness = { ...SPRINT_SETTINGS.messiness, clean: { colors: 4 } };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, messiness })).toMatch('clean');
  });

  it('keeps each mode playable', () => {
    const endless = {
      ...DEFAULT_GAME_CONFIG,
      modes: { ...DEFAULT_GAME_CONFIG.modes, sprint: { clearTarget: null } },
    };
    expect(gameConfigError(endless)).toMatch('Sprint');
    const laggy = {
      ...DEFAULT_GAME_CONFIG,
      modes: {
        ...DEFAULT_GAME_CONFIG.modes,
        versus: { garbageDelay: MIN_VERSUS_GARBAGE_DELAY_MS - 1 },
      },
    };
    expect(gameConfigError(laggy)).toMatch('Versus');
    const full = { ...DEFAULT_GAME_CONFIG, general: { ...SPRINT_SETTINGS, prefillRows: 15 } };
    expect(gameConfigError(full)).toMatch('General');
  });

  it('compares settings whatever the key order', () => {
    const { rules, ...rest } = SPRINT_SETTINGS;
    expect(sameSettings({ rules, ...rest }, { ...rest, rules })).toBe(true);
    expect(sameSettings(SPRINT_SETTINGS, VERSUS_SETTINGS)).toBe(false);
  });
});
