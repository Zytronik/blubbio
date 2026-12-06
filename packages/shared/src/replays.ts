import {
  type GameInput,
  GAME_OUTCOMES,
  type GameSettings,
  type HandlingSettings,
  type PlayStats,
  type Replay,
  SPRINT_SETTINGS,
  decodeInputs,
  encodeInputs,
} from '@blubbio/game';
import { GAME_MODES, type GameMode, MAX_GAME_INPUTS } from './games';
import { RAINBOW_LIMITS } from './game-settings';
import { isOneOf, isRecord, isWholeIn } from './guards';
import { handlingError } from './settings';

export const REPLAY_FILE_EXTENSION = '.bbr';
export const REPLAY_FILE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_GAMES_PAGE_SIZE = 20;
export const DELETED_PLAYER = 'Deleted player';

// "BBR", then the format version, then the compressed JSON body.
const MAGIC = [0x42, 0x42, 0x52];
// 1: one game, without rounds (1.11.0)
const FORMAT_VERSION = 2;
const MAX_SEATS = 1000;
const MAX_ROUNDS = 1000;
// A board's own inputs plus the garbage sent to it
const MAX_BOARD_INPUTS = 2 * MAX_GAME_INPUTS;

export interface ReplayPlayer {
  username: string;
  // Guests and deleted players have no profile to link to.
  registered: boolean;
}

export interface ReplayBoard {
  handling: HandlingSettings;
  // Everything that reached this board: the player's inputs and the garbage sent to them
  inputs: GameInput[];
  // The rainbow meter it started with, when the round before carried some in
  rainbow?: number;
}

export interface ReplayRound {
  seed: number;
  duration: number;
  // The seat that won the round; null for a draw or a game without one
  winner: number | null;
  // By seat
  boards: ReplayBoard[];
}

// A whole match: every round, in order. A solo game is a match of one round.
export interface ReplayFile {
  mode: GameMode;
  playedAt: string;
  rulesVersion: number;
  settings: GameSettings;
  // By seat
  players: ReplayPlayer[];
  rounds: ReplayRound[];
}

// gzip, which the server and the browser each do their own way
export type Compress = (text: string) => Promise<Uint8Array>;
export type Decompress = (bytes: Uint8Array) => Promise<string>;

export type ReplayFileResult = { file: ReplayFile } | { error: string };

// A game's result for its player: a match the host ended has none.
export const GAME_RESULTS = [...GAME_OUTCOMES, 'ended'] as const;
export type GameResult = (typeof GAME_RESULTS)[number];

export interface ProfileGamesQuery {
  mode?: GameMode;
  // A season (`ModeSettings` id) of a solo mode; only with that mode
  season?: number;
  // ISO time: only games played before it, for the next page
  before?: string;
}

export interface ProfileGame {
  id: string;
  mode: GameMode;
  status: GameResult;
  duration: number;
  stats: PlayStats;
  // ms into the levels a survival run started at
  headStart: number;
  playedAt: string;
  opponents: ReplayPlayer[];
  // Rounds won, the player's own first, then the opponents'
  score: number[];
  hasReplay: boolean;
}

export interface ProfileGamesPage {
  games: ProfileGame[];
  hasMore: boolean;
}

export interface GameReplay {
  // The .bbr file in base64
  file: string;
  // The seat of the player whose game this is
  seat: number;
}

// A round as played: one replay per board (`boardReplays` for a match, or one solo replay).
export interface PlayedRound {
  boards: Replay[];
  winner: number | null;
}

export function replayFile(
  mode: GameMode,
  playedAt: string,
  players: ReplayPlayer[],
  rounds: PlayedRound[],
): ReplayFile {
  const first = rounds[0]?.boards[0];
  if (!first || rounds.some((round) => round.boards.length !== players.length)) {
    throw new RangeError('A replay file needs one board per player in every round');
  }
  return {
    mode,
    playedAt,
    rulesVersion: first.rulesVersion,
    settings: first.settings,
    players,
    rounds: rounds.map(({ boards, winner }) => ({
      seed: boards[0]?.seed ?? 0,
      duration: boards[0]?.duration ?? 0,
      winner,
      boards: boards.map(({ handling, inputs, rainbow }) => ({ handling, inputs, rainbow })),
    })),
  };
}

// `round` from 0
export function seatReplay(file: ReplayFile, round: number, seat: number): Replay {
  const played = file.rounds[round];
  const board = played?.boards[seat];
  if (!played || !board) throw new RangeError(`This replay has no round ${round} seat ${seat}`);
  const { rulesVersion, settings } = file;
  const { seed, duration } = played;
  const { handling, inputs, rainbow } = board;
  return { rulesVersion, settings, handling, seed, inputs, duration, rainbow };
}

// Rounds won, by seat
export function roundWins(file: Pick<ReplayFile, 'players' | 'rounds'>): number[] {
  return file.players.map((_, seat) => file.rounds.filter((round) => round.winner === seat).length);
}

export function matchDuration(file: Pick<ReplayFile, 'rounds'>): number {
  return file.rounds.reduce((total, round) => total + round.duration, 0);
}

// The same for every player of the match: whose side is watched is chosen when it's opened.
export function replayFileName(file: ReplayFile): string {
  const names = file.players.map(({ username }) => username.replace(/[^\w-]/g, '_'));
  const [first = 'replay', second] = names;
  const player =
    names.length > 2
      ? `${first}-and-${names.length - 1}-others`
      : [first, second].filter((name) => name !== undefined).join('-vs-');
  const time = file.playedAt.slice(0, 16).replace('T', '-').replace(':', '');
  return `blubbio-${file.mode}-${player}-${time}${REPLAY_FILE_EXTENSION}`;
}

export async function encodeReplayFile(file: ReplayFile, compress: Compress): Promise<Uint8Array> {
  const rounds = file.rounds.map((round) => ({
    ...round,
    boards: round.boards.map((board) => ({ ...board, inputs: encodeInputs(board.inputs) })),
  }));
  const body = await compress(JSON.stringify({ ...file, rounds }));
  const bytes = new Uint8Array(MAGIC.length + 1 + body.length);
  bytes.set(MAGIC);
  bytes[MAGIC.length] = FORMAT_VERSION;
  bytes.set(body, MAGIC.length + 1);
  return bytes;
}

const BROKEN = { error: "This replay file is damaged and can't be played." };

export async function decodeReplayFile(
  bytes: Uint8Array,
  decompress: Decompress,
): Promise<ReplayFileResult> {
  if (bytes.length > REPLAY_FILE_MAX_BYTES) return { error: 'Replay files can be up to 5 MB.' };
  if (!MAGIC.every((byte, i) => bytes[i] === byte)) {
    return { error: "This isn't a blubb.io replay file." };
  }
  const version = bytes[MAGIC.length] ?? 0;
  if (version > FORMAT_VERSION) {
    return { error: 'This replay is from a newer blubb.io. Reload the page to watch it.' };
  }
  try {
    const body: unknown = JSON.parse(await decompress(bytes.slice(MAGIC.length + 1)));
    const file = version === 1 ? parseVersion1(body) : parseReplayBody(body);
    return file ? { file } : BROKEN;
  } catch {
    return BROKEN;
  }
}

function isWhole(value: unknown, min: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= min;
}

function parsePlayer(value: unknown): ReplayPlayer | null {
  if (!isRecord(value)) return null;
  const { username, registered } = value;
  if (typeof username !== 'string' || username.length > 64) return null;
  return typeof registered === 'boolean' ? { username, registered } : null;
}

function parseBoard(value: unknown): ReplayBoard | null {
  if (!isRecord(value)) return null;
  const { handling, inputs, rainbow } = value;
  if (handlingError(handling) !== null) return null;
  const meter = { min: 0, max: RAINBOW_LIMITS.full.max };
  if (rainbow !== undefined && !isWholeIn(rainbow, meter)) return null;
  const decoded = typeof inputs === 'string' ? decodeInputs(inputs, MAX_BOARD_INPUTS) : null;
  return decoded === null
    ? null
    : { handling: handling as HandlingSettings, inputs: decoded, rainbow: rainbow as number };
}

function parseAll<T>(
  values: unknown,
  max: number,
  parse: (value: unknown) => T | null,
): T[] | null {
  if (!Array.isArray(values) || values.length === 0 || values.length > max) return null;
  const parsed = values.map(parse);
  return parsed.every((value) => value !== null) ? (parsed as T[]) : null;
}

function parseRound(value: unknown, seats: number): ReplayRound | null {
  if (!isRecord(value)) return null;
  const { seed, duration, winner, boards } = value;
  if (!isWhole(seed, 0) || !isWhole(duration, 0)) return null;
  if (winner !== null && !(isWhole(winner, 0) && winner < seats)) return null;
  const parsed = parseAll(boards, MAX_SEATS, parseBoard);
  return parsed?.length === seats ? { seed, duration, winner, boards: parsed } : null;
}

// What every version shares; the settings are only checked for being an object: a file is only
// ever watched, and a board the engine can't play shows as an error in the viewer.
function parseHeader(
  value: Record<string, unknown>,
): Omit<ReplayFile, 'players' | 'rounds'> | null {
  const { mode, playedAt, rulesVersion, settings } = value;
  if (!isOneOf(GAME_MODES, mode) || typeof playedAt !== 'string' || !isRecord(settings)) {
    return null;
  }
  if (!isWhole(rulesVersion, 1)) return null;
  // Burning bubbles and the rainbow meter came within rules version 2; games before them had both
  // off, in that version's shape. The aim line's length and the landing bubble's share came later
  // and are only drawn; games before them showed the whole landing bubble. Before rows refilled
  // after a perfect clear, there were none.
  const added = {
    burning: { perBag: 0, everyBags: 1, multiplier: 200 },
    rainbow: null,
    aimLength: SPRINT_SETTINGS.aimLength,
    landingBubble: 100,
    perfectClearRows: 0,
  };
  return {
    mode,
    playedAt,
    rulesVersion,
    settings: { ...added, ...settings } as unknown as GameSettings,
  };
}

function parseReplayBody(value: unknown): ReplayFile | null {
  if (!isRecord(value)) return null;
  const header = parseHeader(value);
  const players = parseAll(value['players'], MAX_SEATS, parsePlayer);
  if (!header || !players) return null;
  const rounds = parseAll(value['rounds'], MAX_ROUNDS, (round) =>
    parseRound(round, players.length),
  );
  return rounds && { ...header, players, rounds };
}

// One game with its seed and duration in the header and a player per board
function parseVersion1(value: unknown): ReplayFile | null {
  if (!isRecord(value)) return null;
  const header = parseHeader(value);
  const { seats, seed, duration } = value;
  const players = parseAll(seats, MAX_SEATS, parsePlayer);
  if (!header || !players) return null;
  const round = parseRound({ seed, duration, winner: null, boards: seats }, players.length);
  return round && { ...header, players, rounds: [round] };
}
