import {
  DEFAULT_MODS,
  DEFAULT_SCORE,
  type GameSettings,
  SPRINT_SETTINGS,
  VERSUS_SETTINGS,
} from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import {
  MIN_VERSUS_GARBAGE_DELAY_MS,
  SETTING_FIELDS,
  chosenOptionsError,
  type ModeSettings,
  gameSettingsError,
  parseGameSettings,
  sameSettings,
  settingValue,
  withGlobalEverywhere,
  withGlobalSettings,
  withSetting,
} from './game-settings';

const HIGHSCORE = {
  ...SPRINT_SETTINGS,
  clearTarget: null,
  timeLimit: 120_000,
  score: DEFAULT_SCORE,
  mods: DEFAULT_MODS,
};

const [FIRST] = SPRINT_SETTINGS.levels;
const SURVIVAL = {
  ...SPRINT_SETTINGS,
  clearTarget: null,
  levels: [
    { ...FIRST, pushEvery: 8000 },
    { ...FIRST, from: 60_000, pushEvery: 4000 },
  ],
  headStarts: [60_000],
};

function modsError(mods: unknown, settings: GameSettings = HIGHSCORE): string | null {
  return chosenOptionsError(settings, { mods, headStart: 0 });
}

function burning(change: object): object {
  return { ...VERSUS_SETTINGS, burning: { ...VERSUS_SETTINGS.burning, ...change } };
}

function rainbow(change: object): object {
  return {
    ...VERSUS_SETTINGS,
    rainbow: VERSUS_SETTINGS.rainbow && { ...VERSUS_SETTINGS.rainbow, ...change },
  };
}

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

  it('keeps fixed settings, and lobby-only ones outside lobbies', () => {
    const fewer = withSetting(SPRINT_SETTINGS, 'colors', 5);
    expect(gameSettingsError(fewer, 'sprint')).toMatch('only changed in lobbies');
    expect(gameSettingsError(fewer, 'sprint', 'lobby')).toBeNull();
    const wider = withSetting(SPRINT_SETTINGS, 'minAngle', 5);
    expect(gameSettingsError(wider, 'sprint', 'lobby')).toMatch("can't be changed");
  });

  it('takes every global setting from another mode and nothing else', () => {
    const from = withSetting(withSetting(VERSUS_SETTINGS, 'rows', 20), 'hold', 'off');
    const merged = withGlobalSettings(SPRINT_SETTINGS, from);
    expect([merged.rules.rows, merged.hold]).toEqual([SPRINT_SETTINGS.rules.rows, 'off']);
    expect(merged.clearTarget).toBe(SPRINT_SETTINGS.clearTarget);
  });

  it('parses settings into their type, or says what is wrong', () => {
    expect(parseGameSettings(SPRINT_SETTINGS, 'sprint')).toEqual({
      ok: true,
      value: SPRINT_SETTINGS,
    });
    expect(parseGameSettings({ hold: 'off' }, 'sprint')).toEqual({
      ok: false,
      error: 'The settings are missing.',
    });
  });

  it('puts global settings into every variant, unless one of them cannot play them', () => {
    const variants: ModeSettings[] = [
      {
        id: 1,
        mode: 'sprint',
        variant: 'standard',
        settings: SPRINT_SETTINGS,
        since: '',
        savedBy: null,
      },
      {
        id: 2,
        mode: 'versus',
        variant: 'ranked',
        settings: VERSUS_SETTINGS,
        since: '',
        savedBy: null,
      },
    ];
    const saved = withGlobalEverywhere(withSetting(VERSUS_SETTINGS, 'hold', 'off'), variants);
    expect(saved.ok && saved.value.map(({ settings }) => settings.hold)).toEqual(['off', 'off']);
    const huge = withSetting(VERSUS_SETTINGS, 'bagSize', 500);
    const refused = withGlobalEverywhere(huge, variants);
    expect(!refused.ok && refused.variant.mode).toBe('sprint');
    expect(withGlobalEverywhere({ hold: 'off' }, variants).ok).toBe(false);
    expect(withGlobalEverywhere('off', variants).ok).toBe(false);
  });

  it('wants the messiness at the start to add up to 100%', () => {
    const prefillMessiness = { ...SPRINT_SETTINGS.prefillMessiness, v1: 90 };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, prefillMessiness }, 'sprint')).toMatch('90%');
    expect(gameSettingsError(SPRINT_SETTINGS, 'sprint')).toBeNull();
  });

  it('checks the tables', () => {
    const attack = { ...SPRINT_SETTINGS.attack, bySize: [] };
    expect(gameSettingsError({ ...SPRINT_SETTINGS, attack }, 'sprint')).toMatch('attack table');
    const [first] = SPRINT_SETTINGS.attack.burningBySize;
    const burningBySize = [{ ...first, droppedMessiness: 'filthy' }];
    expect(
      gameSettingsError(
        { ...SPRINT_SETTINGS, attack: { ...SPRINT_SETTINGS.attack, burningBySize } },
        'sprint',
      ),
    ).toMatch('burning attack table');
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

  it('checks the burning bubbles', () => {
    expect(gameSettingsError(VERSUS_SETTINGS, 'versus')).toBeNull();
    expect(gameSettingsError(burning({ everyBags: 0 }), 'versus')).toMatch('bags');
    expect(gameSettingsError(burning({ hot: true }), 'versus')).toMatch('missing');
    const rules = { ...VERSUS_SETTINGS.rules, bagSize: 3 };
    expect(gameSettingsError({ ...burning({ perBag: 4 }), rules }, 'versus')).toMatch('bag size');
  });

  it('checks the rainbow meter', () => {
    expect(gameSettingsError({ ...VERSUS_SETTINGS, rainbow: null }, 'versus')).toBeNull();
    expect(gameSettingsError(rainbow({ byCombo: [] }), 'versus')).toMatch('fills');
    expect(gameSettingsError(rainbow({ carried: 101 }), 'versus')).toMatch('%');
    expect(gameSettingsError(rainbow({ start: 201 }), 'versus')).toMatch('start');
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

  it('keeps survival ending by dying, with head starts where levels begin', () => {
    expect(gameSettingsError(SURVIVAL, 'survival')).toBeNull();
    expect(gameSettingsError({ ...SURVIVAL, timeLimit: 120_000 }, 'survival')).toMatch('dying');
    expect(gameSettingsError({ ...SURVIVAL, clearTarget: 50 }, 'survival')).toMatch('dying');
    const calm = { ...SURVIVAL, levels: [FIRST], headStarts: [] };
    expect(gameSettingsError(calm, 'survival')).toMatch('never ends');
    const between = { ...SURVIVAL, headStarts: [30_000] };
    expect(gameSettingsError(between, 'survival')).toMatch("doesn't begin a level");
    const byBubbles = { ...SURVIVAL, levelBy: 'cleared' };
    expect(gameSettingsError(byBubbles, 'survival')).toMatch('by time');
    const backwards = { ...SURVIVAL, headStarts: [60_000, 60_000] };
    expect(gameSettingsError(backwards, 'survival')).toMatch('after the one before');
    expect(gameSettingsError({ ...SURVIVAL, headStarts: [0] }, 'survival')).toMatch('head start');
  });

  it('lets players choose only offered mods, once, and none in conflict', () => {
    expect(modsError([])).toBeNull();
    expect(modsError(['messy', 'noHold'])).toBeNull();
    expect(modsError(['messy'], SPRINT_SETTINGS)).toMatch('offered');
    expect(modsError(['fast'])).toMatch('offered');
    expect(modsError(['messy', 'messy'])).toMatch('once');
    expect(modsError(['messy', 'easy'])).toMatch("don't go together");
    expect(modsError('messy')).toMatch('missing');
  });

  it('lets players start only where a head start is offered', () => {
    expect(chosenOptionsError(SURVIVAL, { mods: [], headStart: 0 })).toBeNull();
    expect(chosenOptionsError(SURVIVAL, { mods: [], headStart: 60_000 })).toBeNull();
    expect(chosenOptionsError(SURVIVAL, { mods: [], headStart: 30_000 })).toMatch('offered');
    expect(chosenOptionsError(SPRINT_SETTINGS, { mods: [], headStart: 60_000 })).toMatch('offered');
  });

  it('compares settings whatever the key order', () => {
    const { rules, ...rest } = SPRINT_SETTINGS;
    expect(sameSettings({ rules, ...rest }, { ...rest, rules })).toBe(true);
    expect(sameSettings(SPRINT_SETTINGS, VERSUS_SETTINGS)).toBe(false);
  });
});
