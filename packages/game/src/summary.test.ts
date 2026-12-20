import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { GameInput } from './game';
import { GAME_RULES_VERSION, type Replay } from './replay';
import { DEFAULT_HANDLING, SPRINT_SETTINGS } from './settings';
import { combineStats, parseInputs, summarizeReplay } from './summary';
import { recordedInputLists } from './testing';

function replay(inputs: GameInput[], duration: number): Replay {
  return {
    rulesVersion: GAME_RULES_VERSION,
    settings: SPRINT_SETTINGS,
    handling: DEFAULT_HANDLING,
    seed: 7,
    inputs,
    duration,
  };
}

describe('summarizeReplay', () => {
  it('counts shots and shots per second', () => {
    const shots: GameInput[] = [100, 600, 1100, 1600].map((t) => ({ t, type: 'shoot' }));
    const { status, duration, stats } = summarizeReplay(replay(shots, 2000));
    if (status !== 'playing') return;
    expect(duration).toBe(2000);
    expect(stats.shots).toBe(4);
    expect(stats.shotsPerSecond).toBe(2);
    expect(stats.clears.three + stats.clears.four + stats.clears.fiveOrMore).toBeLessThanOrEqual(4);
  });

  it('gives the same summary for the same replay', () => {
    const inputs: GameInput[] = [
      { t: 0, type: 'press', control: 'left' },
      { t: 150, type: 'release', control: 'left' },
      { t: 200, type: 'shoot' },
      { t: 400, type: 'mirror' },
      { t: 500, type: 'shoot' },
    ];
    expect(summarizeReplay(replay(inputs, 600))).toEqual(summarizeReplay(replay(inputs, 600)));
  });

  it('refuses replays recorded under other rules', () => {
    expect(() => summarizeReplay({ ...replay([], 0), rulesVersion: -1 })).toThrow(RangeError);
  });
});

describe('combineStats', () => {
  it('adds counts, keeps the best and rates over the whole time', () => {
    const shots: GameInput[] = [100, 600].map((t) => ({ t, type: 'shoot' }));
    const one = summarizeReplay(replay(shots, 1000)).stats;
    const two = { ...one, maxCombo: one.maxCombo + 3, largestClear: 9, attack: 2 };
    const both = combineStats([one, two], 4000);
    expect(both.shots).toBe(4);
    expect(both.shotsPerSecond).toBe(1);
    expect(both.maxCombo).toBe(one.maxCombo + 3);
    expect(both.largestClear).toBe(9);
    expect(both.attack).toBe(one.attack + 2);
    expect(both.clears.three).toBe(one.clears.three * 2);
  });
});

describe('parseInputs', () => {
  it('takes any list of inputs in order of time', async () => {
    await fc.assert(
      fc.property(recordedInputLists, (inputs) => {
        expect(parseInputs(inputs, 1000)).toEqual({ ok: true, value: inputs });
      }),
    );
  });

  it('never throws on anything that comes in over the wire', async () => {
    await fc.assert(
      fc.property(fc.anything(), (value) => {
        expect(() => parseInputs(value, 1000)).not.toThrow();
      }),
    );
  });

  it('keeps only what an input is made of', () => {
    const sent = [
      { t: 5, type: 'press', control: 'left', note: 'x'.repeat(1000) },
      { t: 9, type: 'shoot', control: 'left' },
    ];
    expect(parseInputs(sent, 10)).toEqual({
      ok: true,
      value: [
        { t: 5, type: 'press', control: 'left' },
        { t: 9, type: 'shoot' },
      ],
    });
  });

  it('accepts well-formed inputs in order of time', () => {
    const inputs = [
      { t: 0, type: 'press', control: 'right' },
      { t: 10, type: 'shoot' },
      { t: 10, type: 'hold' },
    ];
    expect(parseInputs(inputs, 10)).toEqual({ ok: true, value: inputs });
  });

  it('refuses garbage: only the game sends it', () => {
    expect(parseInputs([{ t: 10, type: 'garbage', rows: 2 }], 10)).toMatchObject({ ok: false });
  });

  it('refuses unknown inputs, times out of order and too many inputs', () => {
    expect(parseInputs([{ t: 0, type: 'teleport' }], 10)).toMatchObject({ ok: false });
    expect(
      parseInputs(
        [
          { t: 5, type: 'shoot' },
          { t: 4, type: 'shoot' },
        ],
        10,
      ),
    ).toMatchObject({ ok: false });
    expect(parseInputs([{ t: 1.5, type: 'shoot' }], 10)).toMatchObject({ ok: false });
    expect(
      parseInputs(
        [
          { t: 0, type: 'shoot' },
          { t: 1, type: 'shoot' },
        ],
        1,
      ),
    ).toMatchObject({ ok: false });
    expect(parseInputs('shoot', 10)).toMatchObject({ ok: false });
  });
});
