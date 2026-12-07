import { type GameEvent, type GameInput, type GameState, advance, createGame, step } from './game';
import { type Replay, checkRulesVersion } from './replay';
import { MESSINESS, type Messiness } from './settings';
import {
  type PlayStats,
  type ShotCounts,
  countShots,
  emptyShotCounts,
  shotsPerSecond,
} from './summary';

// Compact text for a board's inputs: per input the ms since the one before in base 36, then a
// capital letter for its type; garbage adds its rows in base 36, a capital letter for its
// messiness (none before rules version 4) and a dot.
const CODES = {
  'press left': 'A',
  'release left': 'B',
  'press right': 'C',
  'release right': 'D',
  'press toggle': 'E',
  'release toggle': 'F',
  center: 'G',
  mirror: 'H',
  shoot: 'I',
  hold: 'J',
  garbage: 'K',
  rainbow: 'L',
} as const;

type CodeKey = keyof typeof CODES;

const INPUTS_BY_CODE = new Map<string, CodeKey>(
  (Object.entries(CODES) as [CodeKey, string][]).map(([key, code]) => [code, key]),
);
const MESSINESS_CODES = 'MNOPQR';
const TOKEN = /([0-9a-z]+)([A-L])(?:([0-9a-z]+)([M-R])?\.)?/y;

function codeKey(input: GameInput): CodeKey {
  return input.type === 'press' || input.type === 'release'
    ? `${input.type} ${input.control}`
    : input.type;
}

export function encodeInputs(inputs: GameInput[]): string {
  let last = 0;
  return inputs
    .map((input) => {
      const delta = (input.t - last).toString(36);
      last = input.t;
      const rows =
        input.type === 'garbage'
          ? `${input.rows.toString(36)}${messinessCode(input.messiness)}.`
          : '';
      return `${delta}${CODES[codeKey(input)]}${rows}`;
    })
    .join('');
}

function messinessCode(messiness: Messiness | undefined): string {
  return messiness === undefined ? '' : (MESSINESS_CODES[MESSINESS.indexOf(messiness)] ?? '');
}

function inputOf(
  key: CodeKey,
  t: number,
  rows: number | null,
  messiness: Messiness | undefined,
): GameInput | null {
  if (key === 'garbage') {
    if (rows === null || rows < 1) return null;
    return messiness === undefined
      ? { t, type: 'garbage', rows }
      : { t, type: 'garbage', rows, messiness };
  }
  if (rows !== null) return null;
  const [type, control] = key.split(' ');
  if (type === 'press' || type === 'release') {
    if (control === 'left' || control === 'right' || control === 'toggle') {
      return { t, type, control };
    }
    return null;
  }
  return type === 'center' ||
    type === 'mirror' ||
    type === 'shoot' ||
    type === 'hold' ||
    type === 'rainbow'
    ? { t, type }
    : null;
}

// Null when the text isn't a list of at most `max` inputs in order of time.
export function decodeInputs(text: string, max: number): GameInput[] | null {
  const inputs: GameInput[] = [];
  let t = 0;
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const match = TOKEN.exec(text);
    const key = match ? INPUTS_BY_CODE.get(match[2] ?? '') : undefined;
    if (!match || key === undefined || inputs.length >= max) return null;
    t += parseInt(match[1] ?? '', 36);
    const rows = match[3] === undefined ? null : parseInt(match[3], 36);
    const code = match[4];
    const messiness = code === undefined ? undefined : MESSINESS[MESSINESS_CODES.indexOf(code)];
    const input = inputOf(key, t, rows, messiness);
    if (input === null || !Number.isSafeInteger(t)) return null;
    inputs.push(input);
  }
  return inputs;
}

const KEYFRAME_EVERY = 50;

export interface Playback {
  replay: Replay;
  // keyframes[k] is the state after the first k × KEYFRAME_EVERY inputs
  keyframes: GameState[];
  // When the board shot, and when garbage landed on it
  shots: number[];
  landings: number[];
  // cleared[n] is how many bubbles shot n cleared, dropped ones included
  cleared: number[];
  // counts[n] is what the first n shots made
  counts: ShotCounts[];
}

export interface PlaybackPosition {
  state: GameState;
  // The first input not played yet
  next: number;
}

export function createPlayback(replay: Replay): Playback {
  checkRulesVersion(replay);
  let state = createGame(replay.settings, replay.handling, replay.seed, replay.rainbow);
  const playback: Playback = {
    replay,
    keyframes: [state],
    shots: [],
    landings: [],
    cleared: [],
    counts: [emptyShotCounts()],
  };
  const note = (events: GameEvent[], t: number): void => {
    for (const event of events) {
      if (event.type === 'shot') {
        playback.shots.push(t);
        playback.cleared.push(0);
      }
      if (event.type === 'garbageLanded') playback.landings.push(event.at);
      if (event.type === 'cleared' || event.type === 'dropped') {
        const last = playback.cleared.length - 1;
        playback.cleared[last] = (playback.cleared[last] ?? 0) + event.bubbles.length;
      }
    }
    // Only an input with a shot changes the counts.
    if (playback.counts.length > playback.shots.length) return;
    const last = playback.counts.at(-1) ?? emptyShotCounts();
    const counts = { ...last, clears: { ...last.clears }, bounceClears: { ...last.bounceClears } };
    countShots(counts, events);
    playback.counts.push(counts);
  };
  replay.inputs.forEach((input, i) => {
    const played = step(state, input);
    state = played.state;
    note(played.events, input.t);
    if ((i + 1) % KEYFRAME_EVERY === 0) playback.keyframes.push(state);
  });
  if (replay.duration > state.t) note(advance(state, replay.duration).events, replay.duration);
  return playback;
}

// The board at t, played from the nearest keyframe.
export function playbackAt(playback: Playback, t: number): PlaybackPosition {
  const { inputs, duration } = playback.replay;
  const at = Math.round(Math.min(Math.max(t, 0), duration));
  const next = partition(inputs.length, (i) => (inputs[i]?.t ?? Infinity) <= at);
  const keyframe = Math.floor(next / KEYFRAME_EVERY);
  let state = playback.keyframes[keyframe] ?? playback.keyframes[0];
  if (!state) throw new RangeError('A playback always has its first state');
  for (let i = keyframe * KEYFRAME_EVERY; i < next; i++) {
    const input = inputs[i];
    if (input) state = step(state, input).state;
  }
  return { state: advance(state, Math.max(at, state.t)).state, next };
}

// From a position to a later t, with what happened on the way, for sounds and animations.
export function playForward(
  playback: Playback,
  from: PlaybackPosition,
  t: number,
): { position: PlaybackPosition; events: GameEvent[] } {
  const { inputs, duration } = playback.replay;
  const at = Math.round(Math.min(t, duration));
  let { state, next } = from;
  const events: GameEvent[] = [];
  for (let input = inputs[next]; input && input.t <= at; input = inputs[++next]) {
    const played = step(state, input);
    state = played.state;
    events.push(...played.events);
  }
  if (at > state.t) {
    const advanced = advance(state, at);
    state = advanced.state;
    events.push(...advanced.events);
  }
  return { position: { state, next }, events };
}

// The stats the results would show, had the game ended with this board at t.
export function statsAt(playback: Playback, state: GameState, t: number): PlayStats {
  const counts = playback.counts[state.stats.shots] ?? playback.counts.at(-1) ?? emptyShotCounts();
  const time = Math.min(t, state.endedAt ?? t);
  return { ...state.stats, shotsPerSecond: shotsPerSecond(state.stats.shots, time), ...counts };
}

// How many items pass, for items sorted with the passing ones first.
function partition(length: number, passes: (i: number) => boolean): number {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (passes(middle)) low = middle + 1;
    else high = middle;
  }
  return low;
}

// The integral of the biweight kernel (1 − u²)² from 0 to u
function biweightArea(u: number): number {
  const u3 = u * u * u;
  return u - (2 * u3) / 3 + (u3 * u * u) / 5;
}

// Per second at t: the times within ±window of it, each weighted by (1 − d²)² for d its distance
// in windows, over the weight a steady one per ms would get there, clipped to the game. The weights
// fall off smoothly, so the curve has no steps where a shot enters or leaves the window. Averaging
// per-shot rates (1 / gap) instead would always come out higher. With amounts, each time counts
// its amount (bubbles cleared per second) instead of one.
export function rateAt(
  times: number[],
  duration: number,
  t: number,
  window: number,
  amounts?: number[],
): number {
  const from = Math.max(0, t - window);
  const to = Math.min(duration, t + window);
  const area = window * (biweightArea((to - t) / window) - biweightArea((from - t) / window));
  if (!(area > 0)) return 0;
  let weight = 0;
  for (let i = partition(times.length, (j) => (times[j] ?? Infinity) < from); ; i++) {
    const at = times[i];
    if (at === undefined || at > to) break;
    const d = (at - t) / window;
    weight += (1 - d * d) * (1 - d * d) * (amounts?.[i] ?? 1);
  }
  return (weight * 1000) / area;
}

export function rateGraph(
  times: number[],
  duration: number,
  { window, sampleMs, amounts }: { window: number; sampleMs: number; amounts?: number[] },
): number[] {
  const samples: number[] = [];
  for (let t = 0; t <= duration; t += sampleMs) {
    samples.push(rateAt(times, duration, t, window, amounts));
  }
  return samples;
}
