import { VERSUS_SETTINGS } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { settingsDifferences } from './settings-differences';

describe('settingsDifferences', () => {
  it('names each changed value by its setting and where it sits', () => {
    const levels = VERSUS_SETTINGS.levels.map((level, index) =>
      index === 0 ? { ...level, attackMultiplier: 150 } : level,
    );
    const rules = { ...VERSUS_SETTINGS.rules, rows: 14 };
    const changed = { ...VERSUS_SETTINGS, levels, rules };
    expect(settingsDifferences(VERSUS_SETTINGS, changed)).toEqual([
      { label: 'Rows', path: 'rows', from: VERSUS_SETTINGS.rules.rows, to: 14 },
      {
        label: 'Levels',
        path: 'levels[0].attackMultiplier',
        from: VERSUS_SETTINGS.levels[0]?.attackMultiplier,
        to: 150,
      },
    ]);
  });

  it('shows a level that only one side has', () => {
    const [first] = VERSUS_SETTINGS.levels;
    if (!first) throw new Error('Versus has a level');
    const more = { ...VERSUS_SETTINGS, levels: [first, { ...first, from: 60_000 }] };
    expect(settingsDifferences(VERSUS_SETTINGS, more)).toContainEqual({
      label: 'Levels',
      path: 'levels[1].from',
      from: null,
      to: 60_000,
    });
  });

  it('finds nothing between equal settings', () => {
    const copy = {
      ...VERSUS_SETTINGS,
      rules: { ...VERSUS_SETTINGS.rules },
      levels: VERSUS_SETTINGS.levels.map((level) => ({ ...level })),
    };
    expect(settingsDifferences(VERSUS_SETTINGS, copy)).toEqual([]);
  });
});
