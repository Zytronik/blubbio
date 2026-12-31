import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { STRAIGHT_UP, angleAt, shotDirection } from './aim';
import { type Board, RAINBOW, allCells, cellAt, connectedCells } from './board';
import {
  type GameEvent,
  type GameInput,
  type GameState,
  advance,
  bubblesLeft,
  createGame,
  previewShot,
  step,
  timeLeft,
} from './game';
import { applyHeadStart } from './head-start';
import { createMatch, nextRoundRainbow } from './match';
import { applyOptions } from './options';
import { GAME_RULES_VERSION, type Replay, replayStates } from './replay';
import { randomInt } from './rng';
import {
  DEFAULT_HANDLING,
  type GameRules,
  type GameSettings,
  DEFAULT_ATTACK,
  DEFAULT_MESSINESS,
  DEFAULT_RAINBOW,
  DEFAULT_SCORE,
  type Level,
  MESSINESS,
  type Messiness,
  type MessinessWeights,
  SPRINT_SETTINGS,
  VERSUS_SETTINGS,
} from './settings';
import { summarizeReplay } from './summary';
import { type Bubbles, gameInputLists, withBubbles } from './testing';

const SETTINGS: GameSettings = {
  rules: {
    columns: 8,
    rows: 15,
    deathRows: 3,
    colors: 7,
    minAngle: 12,
    maxAngle: 168,
    flightHitbox: 0.8,
    bagSize: 10,
    clearSize: 3,
  },
  previewSize: 5,
  floating: 'stay',
  prefillRows: 0,
  prefillMessiness: only('worst'),
  refillRows: 6,
  messiness: DEFAULT_MESSINESS,
  attack: DEFAULT_ATTACK,
  maxGarbageAtOnce: 3,
  perfectClearRows: 0,
  clearTarget: 100,
  timeLimit: null,
  score: null,
  hold: 'infinite',
  aimLength: 50,
  landingBubble: 0,
  burning: { perBag: 0, everyBags: 1, fromBag: 1 },
  rainbow: null,
  levelBy: 'time',
  levels: [
    {
      from: 0,
      messiness: 'worst',
      garbageDelay: 4000,
      pushEvery: null,
      pushRows: 1,
      scoreMultiplier: 100,
      attackMultiplier: 100,
    },
  ],
  headStarts: [],
};

const EMPTY: GameSettings = { ...SETTINGS, refillRows: 0 };

const [FIRST] = SETTINGS.levels as [Level];

function withLevels(...changes: Partial<Level>[]): Level[] {
  let level = FIRST;
  return changes.map((change) => (level = { ...level, ...change }));
}

function withRules(rules: Partial<GameRules>): GameSettings {
  return { ...EMPTY, rules: { ...EMPTY.rules, ...rules } };
}

function gameWith(bubbles: Bubbles, current: number, settings = EMPTY, burning = false): GameState {
  return withBubbles(createGame(settings, DEFAULT_HANDLING, 1), bubbles, current, burning);
}

function isBurning(bubbles: { burning: boolean }[]): number {
  return bubbles.filter(({ burning }) => burning).length;
}

function firstColors(state: GameState): number[] {
  return [state.current, ...state.queue].slice(0, 10).map(({ color }) => color);
}

function shoot(state: GameState): GameState {
  return step(state, { t: 0, type: 'shoot' }).state;
}

function withMeter(state: GameState, rainbow: number): GameState {
  return { ...state, rainbow };
}

function run(state: GameState, inputs: GameInput[]): GameState {
  return inputs.reduce((current, input) => step(current, input).state, state);
}

function largestGroup(board: Board): number {
  return Math.max(
    0,
    ...allCells(board).map((start) => {
      const color = cellAt(board, start);
      return color === null ? 0 : connectedCells(board, [start], (cell) => cell === color).length;
    }),
  );
}

function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

function randomReplay(seed: number, inputCount: number): Replay {
  const rng = { state: seed };
  const inputs: GameInput[] = [];
  let t = 0;
  for (let i = 0; i < inputCount; i++) {
    t += randomInt(rng, 300);
    const roll = randomInt(rng, 20);
    const control = (['left', 'right', 'toggle'] as const)[randomInt(rng, 3)] ?? 'left';
    if (roll < 4) inputs.push({ t, type: 'press', control });
    else if (roll < 8) inputs.push({ t, type: 'release', control });
    else if (roll < 9) inputs.push({ t, type: 'center' });
    else if (roll < 10) inputs.push({ t, type: 'mirror' });
    else if (roll < 11) inputs.push({ t, type: 'hold' });
    else if (roll < 12) inputs.push({ t, type: 'garbage', rows: 1 + randomInt(rng, 3) });
    else inputs.push({ t, type: 'shoot' });
  }
  return {
    rulesVersion: GAME_RULES_VERSION,
    settings: SETTINGS,
    handling: DEFAULT_HANDLING,
    seed,
    inputs,
    duration: t,
  };
}

function botReplay(seed: number, shots: number): Replay {
  const rng = { state: seed };
  const settings = SETTINGS;
  let state = createGame(settings, DEFAULT_HANDLING, seed);
  const inputs: GameInput[] = [];
  const play = (input: GameInput): void => {
    inputs.push(input);
    state = step(state, input).state;
  };

  for (let shot = 0; shot < shots && state.status === 'playing'; shot++) {
    const t = state.t + 100 + randomInt(rng, 200);
    if (shot % 15 === 14) play({ t, type: 'garbage', rows: 1 + randomInt(rng, 3) });
    if (randomInt(rng, 10) === 0) play({ t, type: 'hold' });

    const aims: GameInput[][] = [];
    for (const control of ['left', 'right'] as const) {
      for (let held = 0; held <= 1300; held += 50) {
        aims.push([
          { t, type: 'center' },
          { t, type: 'press', control },
          { t: t + held, type: 'release', control },
          { t: t + held, type: 'shoot' },
        ]);
      }
    }
    const scored = aims.map((aim) => {
      let tried = state;
      let score = 0;
      for (const input of aim) {
        const result = step(tried, input);
        tried = result.state;
        for (const event of result.events) {
          if (event.type === 'cleared' || event.type === 'dropped') {
            score += 100 * event.bubbles.length;
          }
          if (event.type === 'shot') score -= event.target.row;
        }
      }
      return { aim, score };
    });
    const best = Math.max(...scored.map(({ score }) => score));
    const choices = scored.filter(({ score }) => score === best);
    const chosen = choices[randomInt(rng, choices.length)]?.aim ?? [];
    chosen.forEach(play);
  }
  return {
    rulesVersion: GAME_RULES_VERSION,
    settings,
    handling: DEFAULT_HANDLING,
    seed,
    inputs,
    duration: state.t,
  };
}

describe('aiming', () => {
  it('turns by speed × time held', () => {
    const state = run(createGame(EMPTY, DEFAULT_HANDLING, 1), [
      { t: 0, type: 'press', control: 'left' },
      { t: 500, type: 'release', control: 'left' },
      { t: 600, type: 'press', control: 'toggle' },
      { t: 600, type: 'press', control: 'right' },
      { t: 1600, type: 'release', control: 'right' },
    ]);
    expect(state.aim.angle).toBe(
      STRAIGHT_UP + DEFAULT_HANDLING.aimSpeed * 500 - DEFAULT_HANDLING.toggleAimSpeed * 1000,
    );
  });

  it('is calculated between inputs and stops at the limits', () => {
    const state = run(createGame(EMPTY, DEFAULT_HANDLING, 1), [
      { t: 0, type: 'press', control: 'left' },
    ]);
    expect(angleAt(state.aim, EMPTY.rules, DEFAULT_HANDLING, 250)).toBe(STRAIGHT_UP + 15_000);
    expect(angleAt(state.aim, EMPTY.rules, DEFAULT_HANDLING, 60_000)).toBe(
      EMPTY.rules.maxAngle * 1000,
    );
  });

  it("follows the player's own handling", () => {
    const fast = { aimSpeed: 120, toggleAimSpeed: 1 };
    const state = run(createGame(EMPTY, fast, 1), [
      { t: 0, type: 'press', control: 'left' },
      { t: 250, type: 'release', control: 'left' },
    ]);
    expect(state.aim.angle).toBe(STRAIGHT_UP + 30_000);
  });

  it('centers and mirrors', () => {
    const turned = run(createGame(EMPTY, DEFAULT_HANDLING, 1), [
      { t: 0, type: 'press', control: 'left' },
      { t: 500, type: 'release', control: 'left' },
      { t: 500, type: 'mirror' },
    ]);
    expect(turned.aim.angle).toBe(STRAIGHT_UP - 30_000);
    expect(step(turned, { t: 501, type: 'center' }).state.aim.angle).toBe(STRAIGHT_UP);
  });

  it('points up at 90° and mirrors left and right', () => {
    expect(shotDirection(STRAIGHT_UP)).toEqual({ x: -0, y: -1 });
    const left = shotDirection(135_000);
    const right = shotDirection(45_000);
    expect(left.x).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(right.x).toBeCloseTo(Math.SQRT1_2, 12);
    expect(left.y).toBe(right.y);
  });
});

describe('shooting', () => {
  it('sticks to the ceiling when nothing is in the way', () => {
    const { events } = step(gameWith({}, 2), { t: 0, type: 'shoot' });
    expect(events[0]).toMatchObject({ type: 'shot', color: 2, target: { row: 0 }, bounces: 0 });
  });

  it('slips through gaps narrower than a bubble thanks to its smaller flight hitbox', () => {
    const gap = { 1: { 2: 3, 4: 3 } };
    const through = step(gameWith(gap, 2), { t: 0, type: 'shoot' }).events[0];
    const blocked = step(gameWith(gap, 2, withRules({ flightHitbox: 1.1 })), {
      t: 0,
      type: 'shoot',
    }).events[0];
    expect(through).toMatchObject({ type: 'shot', target: { row: 0 } });
    expect(blocked).toMatchObject({ type: 'shot', target: { row: 1, col: 3 } });
  });

  it('bounces off the walls', () => {
    const state = run(gameWith({}, 2), [
      { t: 0, type: 'press', control: 'right' },
      { t: 2000, type: 'release', control: 'right' },
    ]);
    const path = previewShot(state, 2000);
    expect(path.bounces).toBeGreaterThan(0);
    expect(path.target.row).toBe(0);
  });

  it('clears three of a color and drops what hung from them', () => {
    const state = gameWith({ 0: { 3: 1, 4: 1 }, 1: { 2: 5 } }, 1, { ...EMPTY, floating: 'drop' });
    const { state: after, events } = step(state, { t: 0, type: 'shoot' });
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'shot', target: { row: 1, col: 3 } }),
    );
    expect(events).toContainEqual({
      type: 'dropped',
      bubbles: [{ row: 1, col: 2, color: 5 }],
    });
    expect(after.stats).toMatchObject({ cleared: 3, dropped: 1, perfectClears: 1 });
    expect(events).toContainEqual({ type: 'attack', rows: 7, messiness: 'regular' });
  });

  it('multiplies what a clear sends by its level, rounded down', () => {
    const board = { 0: { 3: 1, 4: 1 }, 1: { 2: 5 } };
    const settings = { ...EMPTY, floating: 'drop' as const };
    const half = gameWith(board, 1, { ...settings, levels: withLevels({ attackMultiplier: 150 }) });
    expect(step(half, { t: 0, type: 'shoot' }).events).toContainEqual({
      type: 'attack',
      rows: 10,
      messiness: 'regular',
    });

    const later = { ...settings, levels: withLevels({}, { from: 1000, attackMultiplier: 200 }) };
    expect(step(gameWith(board, 1, later), { t: 0, type: 'shoot' }).events).toContainEqual({
      type: 'attack',
      rows: 7,
      messiness: 'regular',
    });
    expect(step(gameWith(board, 1, later), { t: 1000, type: 'shoot' }).events).toContainEqual({
      type: 'attack',
      rows: 14,
      messiness: 'regular',
    });
  });

  it('queues perfectClearRows of garbage on a board its own perfect clear emptied', () => {
    const settings = { ...EMPTY, floating: 'drop' as const, perfectClearRows: 1 };
    const state = gameWith({ 0: { 3: 1, 4: 1 }, 1: { 2: 5 } }, 1, settings);
    const { state: after, events } = step(state, { t: 0, type: 'shoot' });
    expect(events).toContainEqual({ type: 'garbageQueued', rows: 1 });
    expect(after.incoming).toHaveLength(1);
  });

  it('wins when enough bubbles are cleared, timed to that shot', () => {
    const state = gameWith({ 0: { 3: 1, 4: 1 } }, 1, { ...EMPTY, clearTarget: 3 });
    const after = step(state, { t: 41_237, type: 'shoot' }).state;
    expect(after).toMatchObject({ status: 'won', endedAt: 41_237 });
    expect(step(after, { t: 50_000, type: 'shoot' }).state).toBe(after);
  });

  it('counts dropped bubbles toward the clear target only when set to', () => {
    const board = { 0: { 3: 1, 4: 1 }, 1: { 2: 5 } };
    const target = { ...EMPTY, clearTarget: 4 };
    const counted = gameWith(board, 1, { ...target, floating: 'count' });
    expect(step(counted, { t: 0, type: 'shoot' }).state.status).toBe('won');
    const dropped = step(gameWith(board, 1, { ...target, floating: 'drop' }), {
      t: 0,
      type: 'shoot',
    });
    expect(dropped.state.status).toBe('playing');
    expect(bubblesLeft(dropped.state)).toBe(1);
  });

  it('loses when a bubble stays in the death rows', () => {
    const settings = withRules({ rows: 2 });
    const state = gameWith(
      {
        0: { ...Array.from({ length: 8 }, () => 0) },
        1: { ...Array.from({ length: 7 }, () => 0) },
      },
      1,
      settings,
    );
    const { state: after, events } = step(state, { t: 0, type: 'shoot' });
    expect(events.at(-1)).toEqual({ type: 'ended', status: 'lost' });
    expect(after.status).toBe('lost');
  });
});

describe('bubbles', () => {
  it('deals the same bubbles for the same seed', () => {
    const a = createGame(SETTINGS, DEFAULT_HANDLING, 42);
    const b = createGame(SETTINGS, DEFAULT_HANDLING, 42);
    const c = createGame(SETTINGS, DEFAULT_HANDLING, 43);
    expect(a).toEqual(b);
    expect([a.current, ...a.queue]).not.toEqual([c.current, ...c.queue]);
  });

  it('deals every color once per bag before repeating', () => {
    const settings = { ...withRules({ bagSize: 7 }), previewSize: 13 };
    const state = createGame(settings, DEFAULT_HANDLING, 7);
    const firstBag = [state.current, ...state.queue.slice(0, 6)].map(({ color }) => color);
    expect(firstBag.toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('holds the current bubble and swaps it back', () => {
    const start = createGame(EMPTY, DEFAULT_HANDLING, 3);
    const held = step(start, { t: 0, type: 'hold' }).state;
    expect(held.hold).toBe(start.current);
    expect(held.current).toBe(start.queue[0]);
    const swapped = step(held, { t: 0, type: 'hold' }).state;
    expect([swapped.current, swapped.hold]).toEqual([held.hold, held.current]);
  });
});

describe('burning bubbles', () => {
  const BURNING = { ...EMPTY, burning: { perBag: 2, everyBags: 2, fromBag: 1 } };

  it("deals each bag's colors as they come with burning off", () => {
    const off = createGame(EMPTY, DEFAULT_HANDLING, 5);
    const on = createGame(BURNING, DEFAULT_HANDLING, 5);
    expect(firstColors(on)).toEqual(firstColors(off));
    expect(isBurning([off.current, ...off.queue])).toBe(0);
  });

  it('burns perBag bubbles in every everyBags-th bag', () => {
    const state = createGame({ ...BURNING, previewSize: 39 }, DEFAULT_HANDLING, 9);
    const bubbles = [state.current, ...state.queue];
    const bags = [0, 1, 2, 3].map((bag) => isBurning(bubbles.slice(bag * 10, bag * 10 + 10)));
    expect(bags).toEqual([2, 0, 2, 0]);
  });

  it('starts burning at fromBag', () => {
    const settings = { ...BURNING, burning: { ...BURNING.burning, fromBag: 2 }, previewSize: 39 };
    const state = createGame(settings, DEFAULT_HANDLING, 9);
    const bubbles = [state.current, ...state.queue];
    const bags = [0, 1, 2, 3].map((bag) => isBurning(bubbles.slice(bag * 10, bag * 10 + 10)));
    expect(bags).toEqual([0, 2, 0, 2]);
  });

  it("keeps the current bag's burning color until the bag is used up", () => {
    const bagSize = 6;
    const settings = {
      ...EMPTY,
      rules: { ...EMPTY.rules, bagSize },
      burning: { perBag: 1, everyBags: 2, fromBag: 1 },
    };
    let state = createGame(settings, DEFAULT_HANDLING, 2);
    const seen: (number | null)[] = [];
    for (let taken = 0; taken < bagSize * 2 && state.status === 'playing'; taken++) {
      if (state.current.burning) expect(state.bagBurning).toBe(state.current.color);
      if (taken % bagSize !== 0) expect(state.bagBurning).toBe(seen.at(-1));
      seen.push(state.bagBurning);
      state = step(state, { t: taken, type: 'shoot' }).state;
    }
    expect(seen).toHaveLength(bagSize * 2);
    expect(seen.slice(bagSize, bagSize * 2).every((color) => color === null)).toBe(true);
  });

  it('keeps burning while held', () => {
    const held = step(gameWith({}, 2, EMPTY, true), { t: 0, type: 'hold' }).state;
    expect(held.hold).toEqual({ color: 2, burning: true });
  });

  const FULL_ROW = { 0: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((col) => [col, 1])) };
  const SCORED = { ...BURNING, score: DEFAULT_SCORE };
  const shootAt = (angle: number, burning: boolean): GameState => {
    const state = gameWith(FULL_ROW, 1, SCORED, burning);
    return step({ ...state, aim: { ...state.aim, angle } }, { t: 0, type: 'shoot' }).state;
  };

  it('sends and scores by the burning rows for a clear off a wall', () => {
    const bounced = gameWith(FULL_ROW, 1, SCORED);
    expect(
      previewShot({ ...bounced, aim: { ...bounced.aim, angle: 20_000 } }, 0).bounces,
    ).toBeGreaterThan(0);
    const plain = shootAt(20_000, false).stats;
    const burned = shootAt(20_000, true).stats;
    expect(plain.cleared).toBe(9);
    const { attack, score } = SCORED;
    expect(plain.attack).toBe((attack.bySize[6]?.rows ?? 0) + attack.perfectClear);
    expect(burned.attack).toBe((attack.burningBySize[6]?.rows ?? 0) + attack.perfectClear);
    expect(burned.score - plain.score).toBe(
      (score.burningBySize[6]?.points ?? 0) - (score.bySize[6]?.points ?? 0),
    );
  });

  it('sends at most its row of the attack table allows, before the perfect clear', () => {
    const { attack } = SCORED;
    const burningBySize = attack.burningBySize.map((row) => ({ ...row, maxRows: 3 }));
    const capped = { ...SCORED, attack: { ...attack, burningBySize } };
    const state = gameWith(FULL_ROW, 1, capped, true);
    const after = step({ ...state, aim: { ...state.aim, angle: 20_000 } }, { t: 0, type: 'shoot' });
    expect(after.state.stats.attack).toBe(3 + attack.perfectClear);
  });

  it("does nothing more for a burning clear that didn't bounce", () => {
    expect(shootAt(STRAIGHT_UP, true).stats).toEqual(shootAt(STRAIGHT_UP, false).stats);
  });
});

describe('rainbow meter', () => {
  const METER = { ...EMPTY, rainbow: DEFAULT_RAINBOW };

  it('fills by clear size and combo, a little for a miss, up to full', () => {
    expect(shoot(gameWith({ 0: { 3: 1, 4: 1 } }, 1, METER)).rainbow).toBe(10 + 10);
    expect(shoot(gameWith({}, 2, METER)).rainbow).toBe(5);
    expect(shoot(withMeter(gameWith({ 0: { 3: 1, 4: 1 } }, 1, METER), 195)).rainbow).toBe(200);
    expect(shoot(gameWith({ 0: { 3: 1, 4: 1 } }, 1)).rainbow).toBe(0);
  });

  it('turns the current bubble into the rainbow only when full, and holds it', () => {
    const almost = step(withMeter(gameWith({}, 2, METER), 199), { t: 0, type: 'rainbow' });
    expect(almost.events).toEqual([]);
    const used = step(withMeter(gameWith({}, 2, METER), 200), { t: 0, type: 'rainbow' });
    expect(used.events).toEqual([{ type: 'rainbow' }]);
    expect(used.state).toMatchObject({ rainbow: 0, current: { color: RAINBOW } });
    expect(step(used.state, { t: 0, type: 'hold' }).state.hold).toBeNull();
  });

  it('clears every color group it touches as one clear', () => {
    const state = gameWith({ 0: { 0: 5, 2: 1, 3: 1, 4: 2, 5: 2 } }, RAINBOW, METER);
    const { stats } = shoot(state);
    expect(stats.cleared).toBe(5);
    expect(stats.attack).toBe(2);
  });

  it('stays as a joker when it clears nothing, and any color clears through it', () => {
    const missed = shoot(gameWith({ 0: { 3: 1 } }, RAINBOW, METER));
    expect(cellAt(missed.board, { row: 1, col: 3 })).toBe(RAINBOW);
    const after = shoot({ ...missed, current: { color: 1, burning: false } });
    expect(after.stats.cleared).toBe(3);
  });

  it("isn't copied into garbage", () => {
    const jokers = { 0: Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map((col) => [col, RAINBOW])) };
    const settings = { ...METER, levels: withLevels({ messiness: 'copyClean' }) };
    const hit = step(gameWith(jokers, 2, settings), { t: 0, type: 'garbage', rows: 3 }).state;
    const landed = advance(hit, 10_000).state;
    expect(landed.board.rows.slice(0, 3).flat()).not.toContain(RAINBOW);
  });

  it('starts each round with what the last one carried over', () => {
    const settings = { ...METER, rainbow: { ...DEFAULT_RAINBOW, start: 10, carried: 50 } };
    expect(nextRoundRainbow(settings, 100)).toBe(60);
    expect(nextRoundRainbow(settings, 1000)).toBe(200);
    expect(nextRoundRainbow(EMPTY, 100)).toBe(0);
    const match = createMatch({
      settings,
      handlings: [DEFAULT_HANDLING, DEFAULT_HANDLING],
      seed: 1,
      rainbows: [60, 0],
    });
    expect(match.boards.map((board) => board.rainbow)).toEqual([60, 0]);
    const fresh = createMatch({
      settings,
      handlings: [DEFAULT_HANDLING, DEFAULT_HANDLING],
      seed: 1,
    });
    expect(fresh.boards.map((board) => board.rainbow)).toEqual([10, 10]);
  });
});

describe('garbage', () => {
  const levels = (Object.keys(DEFAULT_MESSINESS) as Messiness[]).filter((level) => level !== 'v1');

  it.each(levels)('never makes three of a color when %s', (messiness) => {
    for (let seed = 0; seed < 40; seed++) {
      expect(largestGroup(prefilled(messiness, seed))).toBeLessThanOrEqual(2);
    }
  });

  it('makes a pair in every row, like the first version, when v1', () => {
    for (let seed = 0; seed < 40; seed++) {
      const board = prefilled('v1', seed);
      for (const [row, cells] of board.rows.slice(0, 14).entries()) {
        const pair = cells.some((color, col) => {
          if (color === null || cells[col + 1] !== color) return false;
          return connectedCells(board, [{ row, col }], (cell) => cell === color).length >= 2;
        });
        expect(pair).toBe(true);
      }
    }
  });

  it('makes pairs when clean and none when at its worst', () => {
    expect(countPairs(prefilled('clean', 9))).toBeGreaterThan(10);
    expect(countPairs(prefilled('worst', 9))).toBe(0);
  });

  it("picks each prefilled row's messiness by its weight", () => {
    const mixed = countPairs(prefilled({ ...weights(0), clean: 50, worst: 50 }, 9));
    expect(mixed).toBeGreaterThan(0);
    expect(mixed).toBeLessThan(countPairs(prefilled('clean', 9)));
  });

  it('is cancelled by attacks before any is sent', () => {
    const state = step(gameWith({ 0: { 3: 1, 4: 1 } }, 1), {
      t: 0,
      type: 'garbage',
      rows: 2,
    }).state;
    const { state: after, events } = step(state, { t: 1, type: 'shoot' });
    expect(after.incoming).toHaveLength(0);
    expect(events).toContainEqual({ type: 'attack', rows: 5, messiness: 'bad' });
  });

  it("comes as messy as the attack chose, not the receiver's level", () => {
    const [clean, worst] = (['clean', 'worst'] as const).map((messiness) =>
      step(gameWith({}, 1), { t: 0, type: 'garbage', rows: 3, messiness }).state.incoming.flatMap(
        (row) => row.groupSizes,
      ),
    );
    expect(clean.some((size) => size > 1)).toBe(true);
    expect(worst.every((size) => size === 1)).toBe(true);
  });

  it('knows how long each run of a color is when v1', () => {
    const { incoming } = step(gameWith({}, 1), {
      t: 0,
      type: 'garbage',
      rows: 20,
      messiness: 'v1',
    }).state;
    for (const { cells, groupSizes } of incoming) {
      const runs = cells.join('').match(/(.)\1*/g) ?? [];
      expect(groupSizes).toEqual(runs.flatMap((colors) => Array.from(colors, () => colors.length)));
    }
  });

  it.each(MESSINESS)(
    'stays the same with three colors when %s: raise GAME_RULES_VERSION when this changes',
    (messiness) => {
      const settings = {
        ...VERSUS_SETTINGS,
        rules: { ...VERSUS_SETTINGS.rules, colors: 3 },
        prefillRows: 0,
      };
      const { incoming } = step(createGame(settings, DEFAULT_HANDLING, 8), {
        t: 0,
        type: 'garbage',
        rows: 20,
        messiness,
      }).state;
      expect(
        incoming.map((row) => `${row.cells.join('')} in groups of ${row.groupSizes.join(' ')}`),
      ).toMatchSnapshot();
    },
  );

  it('is queued as it arrives and lands up to three rows at a time', () => {
    const queued = step(gameWith({}, 2), { t: 0, type: 'garbage', rows: 4 });
    expect(queued.events).toContainEqual({ type: 'garbageQueued', rows: 4 });
    const landings = queued.state.incoming.map((row) => row.landsAt);
    expect(landings).toEqual([4000, 4000, 4000, 8000]);

    const more = step(queued.state, { t: 1000, type: 'garbage', rows: 3 }).state;
    expect(more.incoming.map((row) => row.landsAt)).toEqual([...landings, 8000, 8000, 12_000]);

    expect(advance(more, 3999).state.incoming).toHaveLength(7);
    const first = advance(more, 4000);
    expect(first.events).toEqual(
      Array.from({ length: 3 }, () => ({ type: 'garbageLanded', at: 4000 })),
    );
    expect(
      first.state.board.rows
        .slice(0, 3)
        .flat()
        .every((cell) => cell !== null),
    ).toBe(true);

    const second = step(first.state, { t: 9000, type: 'hold' });
    expect(second.events.filter((event) => event.type === 'garbageLanded')).toHaveLength(3);
    expect(second.state.incoming).toHaveLength(1);
  });

  it('lands the same however rarely the game is advanced, as in a hidden tab', () => {
    const queued = step(gameWith({}, 2), { t: 0, type: 'garbage', rows: 20 }).state;
    const jumped = advance(queued, 30_000);
    let frames = { state: queued, events: [] as GameEvent[] };
    for (let t = 16; t <= 30_000; t += 16) {
      const next = advance(frames.state, t);
      frames = { state: next.state, events: [...frames.events, ...next.events] };
    }
    expect(jumped.state.board).toEqual(frames.state.board);
    expect(jumped.state).toMatchObject({ status: 'lost', endedAt: frames.state.endedAt });
    expect(jumped.events).toEqual(frames.events);
  });

  it('pushes you out when it reaches the death rows, even while you wait', () => {
    const settings = withRules({ rows: 2 });
    const state = gameWith(
      {
        0: { ...Array.from({ length: 8 }, () => 0) },
        1: { ...Array.from({ length: 7 }, () => 1) },
      },
      2,
      settings,
    );
    const queued = step(state, { t: 0, type: 'garbage', rows: 1 }).state;
    const { state: after, events } = advance(queued, 10_000);
    expect(events.at(-1)).toEqual({ type: 'ended', status: 'lost' });
    expect(after).toMatchObject({ status: 'lost', endedAt: 4000 });
  });
});

describe('levels, points and the time limit', () => {
  const PERFECT = { 0: { 3: 1, 4: 1 }, 1: { 2: 5 } };
  const SCORED = { ...EMPTY, floating: 'drop', score: DEFAULT_SCORE } as const;
  const scoreOf = (settings: GameSettings): number =>
    step(gameWith(PERFECT, 1, settings), { t: 0, type: 'shoot' }).state.stats.score;

  it('scores a clear from the table, the bubbles and the level', () => {
    expect(scoreOf(SCORED)).toBe(30 + 1000 + 3 * 10 + 1 * 20);
    expect(scoreOf({ ...SCORED, levels: withLevels({ scoreMultiplier: 150 }) })).toBe(1620);
    expect(scoreOf(EMPTY)).toBe(0);
  });

  it('wins when the time runs out and ignores what comes after', () => {
    const state = createGame({ ...EMPTY, timeLimit: 2000 }, DEFAULT_HANDLING, 1);
    expect(advance(state, 1999).state.status).toBe('playing');
    expect(timeLeft(state, 500)).toBe(1500);
    const late = step(state, { t: 2500, type: 'shoot' }).state;
    expect(late).toMatchObject({ status: 'won', endedAt: 2000 });
    expect(late.stats.shots).toBe(0);
    expect(timeLeft(late, 2500)).toBe(0);
  });

  it('plays a replay on to its duration, so a time limit ends it', () => {
    const settings = { ...EMPTY, timeLimit: 120_000 };
    const replay: Replay = {
      rulesVersion: GAME_RULES_VERSION,
      settings,
      handling: DEFAULT_HANDLING,
      seed: 1,
      inputs: [{ t: 300, type: 'shoot' }],
      duration: 120_000,
    };
    expect(summarizeReplay(replay)).toMatchObject({ status: 'won', duration: 120_000 });
  });

  it('goes up a level by time', () => {
    const settings: GameSettings = {
      ...EMPTY,
      levels: withLevels({}, { from: 1000, scoreMultiplier: 200 }),
    };
    const later = advance(createGame(settings, DEFAULT_HANDLING, 1), 1000).state;
    expect(later).toMatchObject({ level: 1, levelFrom: 1000, stats: { level: 2 } });
  });

  it('goes up a level by bubbles cleared, after scoring the clear', () => {
    const settings: GameSettings = {
      ...SCORED,
      levelBy: 'cleared',
      levels: withLevels({}, { from: 4, scoreMultiplier: 200 }),
    };
    const after = step(gameWith(PERFECT, 1, settings), { t: 70, type: 'shoot' }).state;
    expect(after).toMatchObject({ level: 1, levelFrom: 70, stats: { score: 1080, level: 2 } });
  });

  it('pushes rows in on a timer, from the level that starts it', () => {
    const settings: GameSettings = {
      ...EMPTY,
      levels: withLevels({ garbageDelay: 500 }, { from: 3000, pushEvery: 1000, pushRows: 2 }),
    };
    const state = createGame(settings, DEFAULT_HANDLING, 1);
    expect(advance(state, 3999).state.incoming).toHaveLength(0);
    const { state: pushed, events } = advance(state, 4000);
    expect(events).toContainEqual({ type: 'garbageQueued', rows: 2 });
    expect(pushed.incoming.map((row) => row.landsAt)).toEqual([4500, 4500]);
    expect(advance(pushed, 5000).state.incoming.map((row) => row.landsAt)).toEqual([5500, 5500]);
  });

  it('holds once per shot when hold is once', () => {
    const start = gameWith({}, 3, { ...EMPTY, hold: 'once' });
    const held = step(start, { t: 0, type: 'hold' }).state;
    const again = step(held, { t: 0, type: 'hold' });
    expect(again.events).toEqual([]);
    expect(again.state.hold).toBe(held.hold);
    const shot = step(held, { t: 0, type: 'shoot' }).state;
    expect(step(shot, { t: 0, type: 'hold' }).events).toEqual([{ type: 'hold' }]);
  });

  it("doesn't hold when hold is off", () => {
    const { state, events } = step(gameWith({}, 3, { ...EMPTY, hold: 'off' }), {
      t: 0,
      type: 'hold',
    });
    expect(events).toEqual([]);
    expect(state).toMatchObject({ hold: null, current: { color: 3 } });
  });

  it('starts a run further along the levels', () => {
    const levels = withLevels({}, { from: 30_000, messiness: 'bad' }, { from: 60_000 });
    const offered = { ...EMPTY, levels, headStarts: [30_000] };
    const started = applyHeadStart(offered, 30_000);
    expect(started.levels).toEqual([
      { ...levels[1], from: 0 },
      { ...levels[2], from: 30_000 },
    ]);
    expect(started.headStarts).toEqual([]);
    expect(applyHeadStart(offered, 0)).toBe(offered);
    expect(() => applyHeadStart(offered, 60_000)).toThrow(RangeError);
    expect(() => applyHeadStart({ ...offered, levelBy: 'cleared' }, 30_000)).toThrow(RangeError);
  });

  it('applies the head start', () => {
    const offered = { ...EMPTY, levels: withLevels({}, { from: 30_000 }), headStarts: [30_000] };
    expect(applyOptions(offered, { headStart: 30_000 })).toEqual(applyHeadStart(offered, 30_000));
  });

  it('ends a run where a pushed row killed it, after the last input', () => {
    const settings = { ...EMPTY, levels: withLevels({ pushEvery: 1000, garbageDelay: 500 }) };
    const summary = summarizeReplay({
      rulesVersion: GAME_RULES_VERSION,
      settings,
      handling: DEFAULT_HANDLING,
      seed: 1,
      inputs: [{ t: 200, type: 'shoot' }],
      duration: 3_600_000,
    });
    const shot = step(createGame(settings, DEFAULT_HANDLING, 1), { t: 200, type: 'shoot' }).state;
    const dead = advance(shot, 3_600_000).state;
    expect(dead.status).toBe('lost');
    expect(summary).toMatchObject({ status: 'lost', duration: dead.endedAt });
    expect(summary.duration).toBeLessThan(60_000);
  });
});

describe('replays', () => {
  it.each([
    ['random inputs', randomReplay(2024, 400)],
    ['a greedy player', botReplay(2024, 150)],
  ])('play the same every time with %s', (_, replay) => {
    const states = replayStates(replay);
    expect(replayStates(replay)).toEqual(states);
    expect(states).toHaveLength(replay.inputs.length + 1);
  });

  it('never change a state they step from, whatever the inputs', async () => {
    const anySettings = fc.constantFrom(SPRINT_SETTINGS, VERSUS_SETTINGS, SETTINGS);
    await fc.assert(
      fc.property(anySettings, fc.nat(), gameInputLists, (settings, seed, inputs) => {
        const start = (): GameState => createGame(settings, DEFAULT_HANDLING, seed);
        const frozen = inputs.reduce(
          (state, input) => deepFreeze(step(state, input).state),
          deepFreeze(start()),
        );
        expect(frozen).toEqual(inputs.reduce((state, input) => step(state, input).state, start()));
      }),
      { numRuns: 60 },
    );
  });

  it('keep the engine stable: raise GAME_RULES_VERSION when this changes', () => {
    const states = replayStates(botReplay(7, 150));
    const last = states.at(-1);
    expect({
      status: last?.status,
      t: last?.t,
      endedAt: last?.endedAt,
      stats: last?.stats,
      board: last?.board.rows.map((cells) => cells.map((cell) => cell ?? '-').join('')),
    }).toMatchSnapshot();
  });

  it('refuse other rules versions', () => {
    expect(() => replayStates({ ...randomReplay(1, 1), rulesVersion: 0 })).toThrow(RangeError);
  });

  it('reject inputs that go back in time', () => {
    const state = step(createGame(EMPTY, DEFAULT_HANDLING, 1), { t: 100, type: 'hold' }).state;
    expect(() => step(state, { t: 99, type: 'hold' })).toThrow(RangeError);
  });
});

function countPairs(board: Board): number {
  return allCells(board).filter((start) => {
    const color = cellAt(board, start);
    return color !== null && connectedCells(board, [start], (cell) => cell === color).length === 2;
  }).length;
}

function only(messiness: Messiness): MessinessWeights {
  return { ...weights(0), [messiness]: 100 };
}

function weights(each: number): MessinessWeights {
  return Object.fromEntries(MESSINESS.map((level) => [level, each])) as MessinessWeights;
}

function prefilled(messiness: Messiness | MessinessWeights, seed: number): Board {
  const prefillMessiness = typeof messiness === 'string' ? only(messiness) : messiness;
  const settings = { ...EMPTY, prefillRows: 14, prefillMessiness };
  return createGame(settings, DEFAULT_HANDLING, seed).board;
}
