import {
  type GameEvent,
  type GameInput,
  type GameState,
  type PlayerInput,
  advance,
  createGame,
  step,
} from './game';
import { type Replay, checkRulesVersion } from './replay';
import type { GameSettings, HandlingSettings } from './settings';

export interface SeatedInput {
  seat: number;
  input: PlayerInput;
}

export interface MatchState {
  t: number;
  boards: GameState[];
}

export interface MatchStep {
  state: MatchState;
  // One list per seat
  events: GameEvent[][];
}

export interface MatchResult {
  winner: number | null;
  endedAt: number;
}

export interface MatchReplay {
  rulesVersion: number;
  settings: GameSettings;
  handlings: HandlingSettings[];
  seed: number;
  inputs: SeatedInput[];
  duration: number;
  // By seat, as in `Replay.rainbow`
  rainbows?: number[];
}

export interface MatchTimeline {
  inputs: SeatedInput[];
  // states[i] comes before inputs[i]; the last one follows every input.
  states: MatchState[];
}

export function createMatch(
  settings: GameSettings,
  handlings: HandlingSettings[],
  seed: number,
  rainbows?: number[],
): MatchState {
  if (handlings.length < 2) throw new RangeError('A match needs at least two players');
  return {
    t: 0,
    boards: handlings.map((handling, seat) =>
      createGame(settings, handling, seed, rainbows?.[seat]),
    ),
  };
}

// The meter a board starts the next round with, from the one it ended this round with
export function nextRoundRainbow(settings: GameSettings, meter: number): number {
  if (!settings.rainbow) return 0;
  const { full, start, carried } = settings.rainbow;
  return Math.min(full, start + Math.floor((meter * carried) / 100));
}

// The match ends with the knockout that leaves at most one board playing, or in a race when the
// first board wins: reaches its clear target, or lasts its time limit.
function decidedAt(boards: GameState[]): number | null {
  const ends = boards
    .map((board) => board.endedAt)
    .filter((endedAt) => endedAt !== null)
    .toSorted((a, b) => a - b);
  const knockout = ends[boards.length - 2] ?? null;
  const won = boards.filter((board) => board.status === 'won').map((board) => board.endedAt ?? 0);
  return won.length > 0 ? Math.min(...won, knockout ?? Infinity) : knockout;
}

// Of the boards that won at that moment, the most points; null for a tie
function bestOf(boards: GameState[], seats: number[]): number | null {
  const points = seats.map((seat) => boards[seat]?.stats.score ?? 0);
  const best = Math.max(...points);
  const top = seats.filter((_, i) => points[i] === best);
  return top.length === 1 ? (top[0] ?? null) : null;
}

export function matchResult({ boards }: MatchState): MatchResult | null {
  const endedAt = decidedAt(boards);
  if (endedAt === null) return null;
  const won = boards.flatMap((board, seat) =>
    board.status === 'won' && board.endedAt === endedAt ? [seat] : [],
  );
  if (won.length > 0) return { winner: bestOf(boards, won), endedAt };
  const winner = boards.findIndex((board) => (board.endedAt ?? Infinity) > endedAt);
  return { winner: winner === -1 ? null : winner, endedAt };
}

export function advanceMatch(match: MatchState, t: number): MatchStep {
  if (matchResult(match) !== null) return { state: match, events: match.boards.map(() => []) };
  const results = match.boards.map((board) => advance(board, t));
  const end = decidedAt(results.map((result) => result.state));
  // A board that tops out after the deciding knockout was still playing when the match ended.
  if (end !== null && end < t) return advanceMatch(match, end);
  return {
    state: { t, boards: results.map((result) => result.state) },
    events: results.map((result) => result.events),
  };
}

export function stepMatch(match: MatchState, input: SeatedInput): MatchStep {
  const { state, events } = playMatchInput(match, input);
  return { state, events };
}

// Also says which inputs reached each board: the player's own and the garbage sent to it.
function playMatchInput(
  match: MatchState,
  { seat, input }: SeatedInput,
): MatchStep & { applied: GameInput[][] } {
  const advanced = advanceMatch(match, input.t);
  const applied: GameInput[][] = match.boards.map(() => []);
  const shooter = advanced.state.boards[seat];
  if (shooter === undefined) throw new RangeError(`There is no seat ${seat}`);
  if (matchResult(advanced.state) !== null) return { ...advanced, applied };

  const boards = [...advanced.state.boards];
  const { events } = advanced;
  const played = step(shooter, input);
  boards[seat] = played.state;
  events[seat]?.push(...played.events);
  applied[seat]?.push(input);
  for (const event of played.events) {
    if (event.type !== 'attack') continue;
    // Free-for-all targeting is undecided; with two players this is the opponent.
    boards.forEach((target, i) => {
      if (i === seat || target.status !== 'playing') return;
      const { rows, messiness } = event;
      const garbage: GameInput = { t: input.t, type: 'garbage', rows, messiness };
      const hit = step(target, garbage);
      boards[i] = hit.state;
      events[i]?.push(...hit.events);
      applied[i]?.push(garbage);
    });
  }
  return { state: { t: input.t, boards }, events, applied };
}

// Each board on its own, as a normal replay: what reached it, in order, until the match ended.
export function boardReplays(replay: MatchReplay): Replay[] {
  checkRulesVersion(replay);
  let match = createMatch(replay.settings, replay.handlings, replay.seed, replay.rainbows);
  const applied: GameInput[][] = replay.handlings.map(() => []);
  for (const input of replay.inputs) {
    const played = playMatchInput(match, input);
    match = played.state;
    played.applied.forEach((inputs, seat) => applied[seat]?.push(...inputs));
  }
  const duration = matchResult(match)?.endedAt ?? replay.duration;
  const { rulesVersion, settings, seed } = replay;
  return replay.handlings.map((handling, seat) => ({
    rulesVersion,
    settings,
    handling,
    seed,
    inputs: applied[seat] ?? [],
    duration,
    rainbow: replay.rainbows?.[seat],
  }));
}

export function createTimeline(match: MatchState): MatchTimeline {
  return { inputs: [], states: [match] };
}

function comesAfter(a: SeatedInput, b: SeatedInput): boolean {
  return (a.input.t - b.input.t || a.seat - b.seat) > 0;
}

// Match order: by time, then seat; a seat's own inputs keep the order they came in.
function orderIndex(inputs: SeatedInput[], input: SeatedInput): number {
  let at = inputs.length;
  while (at > 0 && comesAfter(inputs[at - 1], input)) at--;
  return at;
}

export function insertInOrder(inputs: SeatedInput[], input: SeatedInput): SeatedInput[] {
  return inputs.toSpliced(orderIndex(inputs, input), 0, input);
}

function replayFrom(
  timeline: MatchTimeline,
  inputs: SeatedInput[],
  from: number,
): { timeline: MatchTimeline; events: GameEvent[][] } {
  const states = timeline.states.slice(0, from + 1);
  let events: GameEvent[][] = [];
  inputs.slice(from).forEach((input, i) => {
    const before = states[from + i];
    if (!before) throw new RangeError(`The timeline has no state before input ${from + i}`);
    // Advanced first, so the events are the input's own and not garbage landing on the way.
    const result = stepMatch(i === 0 ? advanceMatch(before, input.input.t).state : before, input);
    states.push(result.state);
    if (i === 0) events = result.events;
  });
  return { timeline: { inputs, states }, events };
}

// Returns the inserted input's own events: the inputs replayed after it already had theirs, and
// garbage landing is time passing, which whoever shows the match advances to on its own.
export function insertInput(
  timeline: MatchTimeline,
  input: SeatedInput,
): { timeline: MatchTimeline; events: GameEvent[][] } {
  const at = orderIndex(timeline.inputs, input);
  return replayFrom(timeline, timeline.inputs.toSpliced(at, 0, input), at);
}

export function removeInput(timeline: MatchTimeline, input: SeatedInput): MatchTimeline {
  const at = timeline.inputs.indexOf(input);
  if (at === -1) return timeline;
  return replayFrom(timeline, timeline.inputs.toSpliced(at, 1), at).timeline;
}

export function latestState({ states }: MatchTimeline): MatchState {
  const last = states.at(-1);
  if (!last) throw new RangeError('The timeline has no states');
  return last;
}

// Inputs before t can no longer arrive: the state at t becomes the timeline's start.
export function settleTimeline(timeline: MatchTimeline, t: number): MatchTimeline {
  const at = timeline.inputs.findIndex(({ input }) => input.t >= t);
  const settled = at === -1 ? timeline.inputs.length : at;
  const before = timeline.states[settled];
  if (!before) throw new RangeError(`The timeline has no state before input ${settled}`);
  return {
    inputs: timeline.inputs.slice(settled),
    states: [advanceMatch(before, t).state, ...timeline.states.slice(settled + 1)],
  };
}

// FNV-1a over everything that changes during a match, to spot desyncs.
export function hashMatch({ t, boards }: MatchState): number {
  const text = JSON.stringify([
    t,
    boards.map((board) => [
      board.t,
      board.status,
      board.endedAt,
      board.board.topRowSmall,
      board.board.rows,
      board.current,
      board.hold,
      board.held,
      board.queue,
      board.bags,
      board.rng.bubbles.state,
      board.rng.garbage.state,
      board.aim.angle,
      board.aim.since,
      board.aim.left,
      board.aim.right,
      board.aim.toggle,
      board.incoming.map((row) => [row.landsAt, row.cells]),
      board.combo,
      board.rainbow,
      Object.values(board.stats),
    ]),
  ]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}
