import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type GameEvent,
  type GameInput,
  type PlayerInput,
  advance,
  createGame,
  step,
} from './game';
import {
  type MatchReplay,
  type SeatedInput,
  advanceMatch,
  boardReplays,
  createMatch,
  insertInOrder,
  matchResult,
  stepMatch,
} from './match';
import {
  createPlayback,
  decodeInputs,
  encodeInputs,
  playForward,
  playbackAt,
  rateGraph,
  statsAt,
} from './playback';
import { summarizeReplay } from './summary';
import { GAME_RULES_VERSION, type Replay } from './replay';
import { randomInt } from './rng';
import { DEFAULT_HANDLING, type GameSettings, SPRINT_SETTINGS, VERSUS_SETTINGS } from './settings';
import { gameInputLists } from './testing';

const BUSY: GameSettings = {
  ...VERSUS_SETTINGS,
  rules: { ...VERSUS_SETTINGS.rules, colors: 3 },
  hold: 'infinite',
  prefillMessiness: { copyClean: 0, clean: 0, regular: 0, bad: 0, worst: 0, v1: 100 },
};
const HANDLINGS = [DEFAULT_HANDLING, { aimSpeed: 90, toggleAimSpeed: 20 }];

function randomInputs(seed: number, count: number, gap = 250): PlayerInput[] {
  const rng = { state: seed };
  const inputs: PlayerInput[] = [];
  let t = 0;
  for (let i = 0; i < count; i++) {
    t += randomInt(rng, gap);
    const roll = randomInt(rng, 12);
    const control = (['left', 'right', 'toggle'] as const)[roll % 3] ?? 'left';
    if (roll < 3) inputs.push({ t, type: 'press', control });
    else if (roll < 6) inputs.push({ t, type: 'release', control });
    else if (roll < 7) inputs.push({ t, type: 'hold' });
    else if (roll < 8) inputs.push({ t, type: roll % 2 === 0 ? 'center' : 'mirror' });
    else inputs.push({ t, type: 'shoot' });
  }
  return inputs;
}

function soloReplay(seed: number): Replay {
  const inputs = randomInputs(seed, 400);
  return {
    rulesVersion: GAME_RULES_VERSION,
    settings: SPRINT_SETTINGS,
    handling: DEFAULT_HANDLING,
    seed,
    inputs,
    duration: (inputs.at(-1)?.t ?? 0) + 2000,
  };
}

function matchReplay(seed: number): MatchReplay {
  const inputs = [randomInputs(seed, 300), randomInputs(seed + 1, 300)]
    .flatMap((list, seat) => list.map((input): SeatedInput => ({ seat, input })))
    .reduce<SeatedInput[]>((ordered, input) => insertInOrder(ordered, input), []);
  return {
    rulesVersion: GAME_RULES_VERSION,
    settings: BUSY,
    handlings: HANDLINGS,
    seed,
    inputs,
    duration: (inputs.at(-1)?.input.t ?? 0) + 2000,
  };
}

function fromStart(replay: Replay, t: number): ReturnType<typeof createGame> {
  let state = createGame(replay.settings, replay.handling, replay.seed);
  for (const input of replay.inputs) {
    if (input.t > t) break;
    state = step(state, input).state;
  }
  return advance(state, Math.max(t, state.t)).state;
}

describe('input encoding', () => {
  it('gives back the same inputs, garbage included', () => {
    const inputs: GameInput[] = [
      ...randomInputs(3, 200),
      { t: 60_000, type: 'garbage', rows: 40 },
      { t: 60_000, type: 'garbage', rows: 3, messiness: 'copyClean' },
      { t: 60_000, type: 'garbage', rows: 1, messiness: 'v1' },
      { t: 60_000, type: 'shoot' },
      { t: 60_001, type: 'rainbow' },
    ];
    const text = encodeInputs(inputs);
    expect(decodeInputs(text, 1000)).toEqual(inputs);
    expect(text.length / inputs.length).toBeLessThan(4);
  });

  it('gives back any inputs, edits and garbage included', () => {
    fc.assert(
      fc.property(gameInputLists, (inputs) => {
        expect(decodeInputs(encodeInputs(inputs), 1000)).toEqual(inputs);
      }),
    );
  });

  it('reads any text as inputs or refuses it, and writes what it read the same way', () => {
    const tokens = fc
      .array(
        fc.oneof(
          fc.stringMatching(/^[0-9a-z]{1,3}[A-L]$/),
          fc.stringMatching(/^[0-9a-z]{1,2}K[0-9a-z]{1,2}[M-R]?\.$/),
          fc.stringMatching(/^[0-9a-z]S[0-9a-z](?:[0-9a-z]{1,2}\.){0,4};$/),
          fc.string({ unit: fc.constantFrom(...'0aIKMRS.;'), maxLength: 2 }),
        ),
        { maxLength: 12 },
      )
      .map((pieces) => pieces.join(''));
    fc.assert(
      fc.property(tokens, (text) => {
        const inputs = decodeInputs(text, 1000);
        if (inputs !== null) expect(decodeInputs(encodeInputs(inputs), 1000)).toEqual(inputs);
      }),
      { numRuns: 2000 },
    );
  });

  it('refuses text that is not a list of inputs', () => {
    expect(decodeInputs('', 10)).toEqual([]);
    for (const text of ['12', 'I', '5Z', '5K', '5K0.', '5K3S.', '5KM.', '5I3.', '5I ', '5I5I']) {
      expect(decodeInputs(text, text === '5I5I' ? 1 : 10)).toBeNull();
    }
  });
});

describe('playback', () => {
  it('shows the same board at any time as playing from the start', () => {
    const replay = soloReplay(5);
    const playback = createPlayback(replay);
    const rng = { state: 9 };
    for (let i = 0; i < 40; i++) {
      const t = randomInt(rng, replay.duration + 1);
      expect(playbackAt(playback, t).state).toEqual(fromStart(replay, t));
    }
  });

  it('plays forward in steps to the same board, with every shot on the way', () => {
    const replay = soloReplay(6);
    const playback = createPlayback(replay);
    let position = playbackAt(playback, 0);
    let shots = 0;
    for (let t = 0; t <= replay.duration; t += 16) {
      const played = playForward(playback, position, t);
      position = played.position;
      shots += played.events.filter((event) => event.type === 'shot').length;
    }
    const last = playForward(playback, position, replay.duration).position;
    expect(last.state).toEqual(playbackAt(playback, replay.duration).state);
    expect(shots).toBe(playback.shots.length);
    expect(playback.shots.length).toBe(last.state.stats.shots);
    expect(statsAt(playback, last.state, replay.duration)).toEqual(summarizeReplay(replay).stats);
    const { cleared, dropped } = last.state.stats;
    expect(playback.cleared.reduce((sum, bubbles) => sum + bubbles, 0)).toBe(cleared + dropped);
  });

  it('plays each board of a match on its own, the same as the match', () => {
    for (const seed of [11, 12, 13]) {
      const replay = matchReplay(seed);
      let match = createMatch(replay);
      const landed = replay.handlings.map(() => 0);
      const count = (events: GameEvent[][]): void =>
        events.forEach((list, seat) => {
          landed[seat] =
            (landed[seat] ?? 0) + list.filter((event) => event.type === 'garbageLanded').length;
        });
      for (const input of replay.inputs) {
        const played = stepMatch(match, input);
        match = played.state;
        count(played.events);
      }
      const end = matchResult(match)?.endedAt ?? replay.duration;
      const ended = advanceMatch(match, end);
      count(ended.events);

      const boards = boardReplays(replay);
      boards.forEach((board, seat) => {
        const playback = createPlayback(board);
        expect(board.duration).toBe(end);
        expect(playbackAt(playback, end).state).toEqual(ended.state.boards[seat]);
        expect(playback.landings).toHaveLength(landed[seat] ?? -1);
      });
      expect(landed.some((rows) => rows > 0)).toBe(true);
    }
  });
});

describe('rate graph', () => {
  it('averages out to the real rate', () => {
    const rng = { state: 4 };
    const times: number[] = [];
    for (let t = 0; t < 60_000; t += 100 + randomInt(rng, 900)) times.push(t);
    const duration = 60_000;
    const samples = rateGraph(times, duration, { window: 1500, sampleMs: 100 });
    const average = samples.reduce((sum, rate) => sum + rate, 0) / samples.length;
    expect(average).toBeCloseTo((times.length * 1000) / duration, 1);
  });

  it('weighs shots by their distance, clipped to the game', () => {
    const samples = rateGraph([0, 500, 1000], 1000, { window: 500, sampleMs: 500 });
    expect(samples.map((rate) => rate.toFixed(3))).toEqual(['3.750', '1.875', '3.750']);
  });

  it('counts each time its amount', () => {
    const times = [1000, 2000, 3000];
    const once = rateGraph(times, 4000, { window: 1500, sampleMs: 500 });
    const thrice = rateGraph(times, 4000, { window: 1500, sampleMs: 500, amounts: [3, 3, 3] });
    thrice.forEach((rate, i) => expect(rate).toBeCloseTo((once[i] ?? 0) * 3, 9));
  });

  it('reads a steady rate as that rate', () => {
    const times = Array.from({ length: 101 }, (_, i) => i * 100);
    const inside = rateGraph(times, 10_000, { window: 1500, sampleMs: 2500 }).slice(1, -1);
    for (const sample of inside) expect(sample).toBeCloseTo(10, 1);
  });
});
