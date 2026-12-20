import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type GameEvent, type GameState, type PlayerInput, step } from './game';
import {
  type MatchReplay,
  type MatchState,
  type SeatedInput,
  advanceMatch,
  boardReplays,
  createMatch,
  createTimeline,
  hashMatch,
  insertInOrder,
  insertInput,
  latestState,
  matchResult,
  removeInput,
  settleTimeline,
  stepMatch,
} from './match';
import { GAME_RULES_VERSION } from './replay';
import { randomInt } from './rng';
import { DEFAULT_HANDLING, type GameSettings, VERSUS_SETTINGS } from './settings';
import { type GameSummary, summarizeReplay } from './summary';
import { type Bubbles, recordedInputLists, withBubbles } from './testing';

const EMPTY: GameSettings = { ...VERSUS_SETTINGS, prefillRows: 0 };
const CRAMPED: GameSettings = { ...EMPTY, rules: { ...EMPTY.rules, rows: 2 } };
const BUSY: GameSettings = { ...VERSUS_SETTINGS, rules: { ...VERSUS_SETTINGS.rules, colors: 3 } };
const HANDLINGS = [DEFAULT_HANDLING, { aimSpeed: 90, toggleAimSpeed: 20 }];
const FULL_TOP = { 0: { ...Array.from({ length: 8 }, () => 0) } };
const NEAR_DEATH = { ...FULL_TOP, 1: { ...Array.from({ length: 7 }, () => 1) } };

function matchWith(boards: [Bubbles, number][], settings = EMPTY): MatchState {
  const match = createMatch({ settings, handlings: HANDLINGS, seed: 1 });
  return {
    ...match,
    boards: match.boards.map((board, seat) => {
      const [bubbles, current] = boards[seat] ?? [{}, 0];
      return withBubbles(board, bubbles, current);
    }),
  };
}

function boardOf(match: MatchState, seat: number): GameState {
  const board = match.boards[seat];
  if (!board) throw new RangeError(`No seat ${seat}`);
  return board;
}

function withGarbage(match: MatchState, seat: number, t: number): MatchState {
  const boards = [...match.boards];
  boards[seat] = step(boardOf(match, seat), { t, type: 'garbage', rows: 1 }).state;
  return { ...match, boards };
}

function randomInputs(seed: number, count: number): PlayerInput[] {
  const rng = { state: seed };
  const inputs: PlayerInput[] = [];
  let t = 0;
  for (let i = 0; i < count; i++) {
    t += randomInt(rng, 250);
    const roll = randomInt(rng, 10);
    const control = roll % 2 === 0 ? 'left' : 'right';
    if (roll < 3) inputs.push({ t, type: 'press', control });
    else if (roll < 6) inputs.push({ t, type: 'release', control });
    else if (roll < 7) inputs.push({ t, type: 'hold' });
    else inputs.push({ t, type: 'shoot' });
  }
  return inputs;
}

function randomMatchInputs(seed: number): SeatedInput[] {
  return [randomInputs(seed, 300), randomInputs(seed + 1, 300)]
    .flatMap((inputs, seat) => inputs.map((input) => ({ seat, input })))
    .reduce<SeatedInput[]>((ordered, input) => insertInOrder(ordered, input), []);
}

const LAG = 600;

function rollBack(
  start: MatchState,
  ordered: SeatedInput[],
  lag: () => number,
): { expected: MatchState; rolledBack: MatchState } {
  const end = (ordered.at(-1)?.input.t ?? 0) + 1000;
  const lastArrival = [0, 0];
  const arrivals = ordered
    .toSorted((a, b) => a.seat - b.seat)
    .map((input) => {
      const at = Math.max(lastArrival[input.seat] ?? 0, input.input.t + lag());
      lastArrival[input.seat] = at;
      return { at, input };
    })
    .toSorted((a, b) => a.at - b.at || a.input.seat - b.input.seat);
  let timeline = createTimeline(start);
  let settled = 0;
  for (const { at, input } of arrivals) {
    timeline = insertInput(timeline, input).timeline;
    if (at - LAG > settled) {
      settled = at - LAG;
      timeline = settleTimeline(timeline, settled);
    }
  }
  return {
    expected: advanceMatch(play(start, ordered), end).state,
    rolledBack: advanceMatch(latestState(timeline), end).state,
  };
}

function play(match: MatchState, inputs: SeatedInput[]): MatchState {
  return inputs.reduce((state, input) => stepMatch(state, input).state, match);
}

function summarize(replay: MatchReplay): GameSummary[] {
  return boardReplays(replay).map(summarizeReplay);
}

function eventsOf(events: GameEvent[][], seat: number): GameEvent[] {
  return events[seat] ?? [];
}

function ended(board: GameState, status: 'won' | 'lost', at: number, score = 0): GameState {
  return {
    ...board,
    status,
    endedAt: at,
    stats: { ...board.stats, score },
  };
}

describe('matches', () => {
  it('deal every player the same bubbles, each with their own handling', () => {
    const [a, b] = createMatch({ settings: VERSUS_SETTINGS, handlings: HANDLINGS, seed: 5 }).boards;
    expect(a?.board).toEqual(b?.board);
    expect([a?.current, ...(a?.queue ?? [])]).toEqual([b?.current, ...(b?.queue ?? [])]);
    expect(b?.handling).toEqual(HANDLINGS[1]);
  });

  it('send attacks to the opponent as garbage at the same moment', () => {
    const match = matchWith([[{ 0: { 3: 1, 4: 1 } }, 1]]);
    const { state, events } = stepMatch(match, { seat: 0, input: { t: 500, type: 'shoot' } });
    expect(eventsOf(events, 0)).toContainEqual({ type: 'attack', rows: 7, messiness: 'bad' });
    expect(eventsOf(events, 1)).toContainEqual({ type: 'garbageQueued', rows: 7 });
    const target = boardOf(state, 1);
    expect(target.stats.garbageReceived).toBe(7);
    expect(target.incoming.map((row) => row.landsAt)).toEqual([
      1500, 1500, 1500, 2500, 2500, 2500, 3500,
    ]);
  });

  it('cancel incoming garbage before sending the rest', () => {
    const fourClear = { 0: { 0: 5, 2: 1, 3: 1, 4: 1 } };
    const attacked = stepMatch(
      matchWith([
        [fourClear, 1],
        [{ 0: { 3: 2, 4: 2 } }, 2],
      ]),
      { seat: 0, input: { t: 0, type: 'shoot' } },
    ).state;
    expect(boardOf(attacked, 1).incoming).toHaveLength(1);

    const { state, events } = stepMatch(attacked, { seat: 1, input: { t: 100, type: 'shoot' } });
    expect(eventsOf(events, 1)).toContainEqual({ type: 'attack', rows: 6, messiness: 'bad' });
    expect(boardOf(state, 1).incoming).toHaveLength(VERSUS_SETTINGS.perfectClearRows);
    expect(boardOf(state, 0).incoming).toHaveLength(6);
  });

  it('end with the first knockout and ignore inputs after it', () => {
    const match = matchWith(
      [
        [NEAR_DEATH, 2],
        [NEAR_DEATH, 2],
      ],
      CRAMPED,
    );
    const over = stepMatch(match, { seat: 0, input: { t: 100, type: 'shoot' } }).state;
    expect(matchResult(over)).toEqual({ winner: 1, endedAt: 100 });
    expect(stepMatch(over, { seat: 1, input: { t: 100, type: 'shoot' } }).state).toBe(over);
  });

  it("don't count a knockout that comes after the deciding one", () => {
    const match = withGarbage(
      withGarbage(
        matchWith(
          [
            [NEAR_DEATH, 2],
            [NEAR_DEATH, 2],
          ],
          CRAMPED,
        ),
        0,
        0,
      ),
      1,
      200,
    );
    const { state } = advanceMatch(match, 5000);
    expect(matchResult(state)).toEqual({ winner: 1, endedAt: 1000 });
    expect(boardOf(state, 1).status).toBe('playing');
    expect(state.t).toBe(1000);
  });

  it('are a draw when both players are knocked out at the same moment', () => {
    const match = withGarbage(
      withGarbage(
        matchWith(
          [
            [NEAR_DEATH, 2],
            [NEAR_DEATH, 2],
          ],
          CRAMPED,
        ),
        0,
        0,
      ),
      1,
      0,
    );
    expect(matchResult(advanceMatch(match, 5000).state)).toEqual({ winner: null, endedAt: 1000 });
  });

  it('end a race with the first board to win, by points when both win at once', () => {
    const [a, b] = createMatch({ settings: EMPTY, handlings: HANDLINGS, seed: 1 }).boards;
    if (!a || !b) throw new Error('two boards');
    expect(matchResult({ t: 900, boards: [a, ended(b, 'won', 900)] })).toEqual({
      winner: 1,
      endedAt: 900,
    });
    const timeUp = [ended(a, 'won', 900, 300), ended(b, 'won', 900, 200)];
    expect(matchResult({ t: 900, boards: timeUp })?.winner).toBe(0);
    const tied = [ended(a, 'won', 900, 300), ended(b, 'won', 900, 300)];
    expect(matchResult({ t: 900, boards: tied })?.winner).toBeNull();
    const knockedOut = [ended(a, 'lost', 500), ended(b, 'won', 900)];
    expect(matchResult({ t: 900, boards: knockedOut })).toEqual({ winner: 1, endedAt: 500 });
  });

  it('count every player their own stats from the replay', () => {
    const inputs = randomMatchInputs(11);
    const match = play(createMatch({ settings: BUSY, handlings: HANDLINGS, seed: 11 }), inputs);
    const summaries = summarize({
      rulesVersion: GAME_RULES_VERSION,
      settings: BUSY,
      handlings: HANDLINGS,
      seed: 11,
      inputs,
      duration: inputs.at(-1)?.input.t ?? 0,
    });
    expect(summaries.map((summary) => summary.stats.garbageReceived)).toEqual(
      match.boards.map((board) => board.stats.garbageReceived),
    );
    expect(summaries.map((summary) => summary.status)).toEqual(
      match.boards.map((board) => board.status),
    );
  });

  it('count a round from the rainbow meters its boards carried in', () => {
    const full = VERSUS_SETTINGS.rainbow?.full ?? 0;
    const rainbows = [full, full];
    const inputs = randomMatchInputs(12).flatMap((seated, index): SeatedInput[] =>
      index % 10 === 0
        ? [seated, { ...seated, input: { t: seated.input.t, type: 'rainbow' as const } }]
        : [seated],
    );
    const match = play(
      createMatch({ settings: BUSY, handlings: HANDLINGS, seed: 12, rainbows }),
      inputs,
    );
    const summaries = summarize({
      rulesVersion: GAME_RULES_VERSION,
      settings: BUSY,
      handlings: HANDLINGS,
      seed: 12,
      inputs,
      duration: inputs.at(-1)?.input.t ?? 0,
      rainbows,
    });
    const counted = summaries.map(({ stats }, seat) => {
      const played = boardOf(match, seat).stats;
      return Object.fromEntries(Object.keys(played).map((key) => [key, Reflect.get(stats, key)]));
    });
    expect(counted).toEqual(match.boards.map(({ stats }) => stats));
  });
});

describe('rollback', () => {
  it('ends the same whatever order and delay the inputs arrive with', () => {
    for (const seed of [1, 2, 3]) {
      const ordered = randomMatchInputs(seed);
      const start = createMatch({ settings: BUSY, handlings: HANDLINGS, seed });
      const rng = { state: seed };
      const { expected, rolledBack } = rollBack(start, ordered, () => randomInt(rng, LAG));
      expect(expected.boards.some((board) => board.stats.garbageReceived > 0)).toBe(true);
      expect(rolledBack).toEqual(expected);
      expect(hashMatch(rolledBack)).toBe(hashMatch(expected));
    }
  });

  it('ends the same for any inputs, edits included, and any lag', async () => {
    const seats = fc.tuple(recordedInputLists, recordedInputLists);
    const lags = fc.array(fc.nat({ max: LAG }), { maxLength: 300, size: 'max' });
    await fc.assert(
      fc.property(fc.nat(), seats, lags, (seed, [first, second], lag) => {
        const ordered = [first, second]
          .flatMap((inputs, seat) => inputs.map((input) => ({ seat, input })))
          .reduce<SeatedInput[]>((list, input) => insertInOrder(list, input), []);
        const start = createMatch({ settings: BUSY, handlings: HANDLINGS, seed });
        let next = 0;
        const { expected, rolledBack } = rollBack(start, ordered, () => lag[next++] ?? 0);
        expect(rolledBack).toEqual(expected);
        expect(hashMatch(rolledBack)).toBe(hashMatch(expected));
      }),
      { numRuns: 40 },
    );
  });

  it('gives the inserted input its events and nothing for the inputs replayed after it', () => {
    const match = matchWith([[{ 0: { 3: 1, 4: 1 } }, 1]]);
    const later = insertInput(createTimeline(match), {
      seat: 1,
      input: { t: 800, type: 'hold' },
    }).timeline;
    const { events } = insertInput(later, { seat: 0, input: { t: 500, type: 'shoot' } });
    expect(eventsOf(events, 0)).toContainEqual({ type: 'attack', rows: 7, messiness: 'bad' });
    expect(eventsOf(events, 1)).not.toContainEqual({ type: 'hold' });
  });

  it("leaves garbage landing on the way out of the inserted input's events", () => {
    const attacked = withGarbage(matchWith([]), 1, 0);
    const { events } = insertInput(createTimeline(attacked), {
      seat: 1,
      input: { t: 2000, type: 'hold' },
    });
    expect(eventsOf(events, 1)).toEqual([{ type: 'hold' }]);
  });

  it('takes an input back out as if it never came', () => {
    const inputs = randomMatchInputs(4).slice(0, 40);
    const start = createMatch({ settings: BUSY, handlings: HANDLINGS, seed: 4 });
    const full = inputs.reduce(
      (timeline, input) => insertInput(timeline, input).timeline,
      createTimeline(start),
    );
    const removed = inputs[10];
    if (!removed) throw new RangeError('Too few inputs');
    expect(latestState(removeInput(full, removed))).toEqual(
      play(
        start,
        inputs.filter((input) => input !== removed),
      ),
    );
  });

  it('spots a different state in the hash', () => {
    const match = createMatch({ settings: VERSUS_SETTINGS, handlings: HANDLINGS, seed: 3 });
    const turned = stepMatch(match, { seat: 1, input: { t: 10, type: 'press', control: 'left' } });
    expect(hashMatch(match)).toBe(
      hashMatch(createMatch({ settings: VERSUS_SETTINGS, handlings: HANDLINGS, seed: 3 })),
    );
    expect(hashMatch(turned.state)).not.toBe(hashMatch(advanceMatch(match, 10).state));
    const [first, second] = match.boards;
    if (!first || !second) throw new Error('Two boards');
    for (const change of [{ pushFrom: 5 }, { levelFrom: 5 }, { level: 1 }, { bagBurning: 2 }]) {
      const changed = { ...match, boards: [{ ...first, ...change }, second] };
      expect(hashMatch(changed)).not.toBe(hashMatch(match));
    }
  });
});
