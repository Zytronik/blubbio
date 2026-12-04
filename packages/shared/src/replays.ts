import {
  type GameInput,
  type GameOutcome,
  type GameSettings,
  type HandlingSettings,
  type PlayStats,
  type Replay,
  decodeInputs,
  encodeInputs,
} from '@blubbio/game';
import { GAME_MODES, type GameMode, MAX_GAME_INPUTS } from './games';
import { isOneOf, isRecord } from './guards';
import { handlingError } from './settings';

export const REPLAY_FILE_EXTENSION = '.bbr';
export const REPLAY_FILE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_GAMES_PAGE_SIZE = 20;
export const DELETED_PLAYER = 'Deleted player';

// "BBR", then the format version, then the compressed JSON body.
const MAGIC = [0x42, 0x42, 0x52];
const FORMAT_VERSION = 1;
const MAX_SEATS = 1000;
// A board's own inputs plus the garbage sent to it
const MAX_BOARD_INPUTS = 2 * MAX_GAME_INPUTS;

export interface ReplayPlayer {
  username: string;
  // Guests and deleted players have no profile to link to.
  registered: boolean;
}

export interface ReplaySeat extends ReplayPlayer {
  handling: HandlingSettings;
  // Everything that reached this board: the player's inputs and the garbage sent to them
  inputs: GameInput[];
}

export interface ReplayFile {
  mode: GameMode;
  playedAt: string;
  rulesVersion: number;
  settings: GameSettings;
  seed: number;
  duration: number;
  seats: ReplaySeat[];
}

// gzip, which the server and the browser each do their own way
export type Compress = (text: string) => Promise<Uint8Array>;
export type Decompress = (bytes: Uint8Array) => Promise<string>;

export type ReplayFileResult = { file: ReplayFile } | { error: string };

export interface ProfileGamesQuery {
  mode?: GameMode;
  // ISO time: only games played before it, for the next page
  before?: string;
}

export interface ProfileGame {
  id: string;
  mode: GameMode;
  status: GameOutcome;
  duration: number;
  stats: PlayStats;
  playedAt: string;
  opponents: ReplayPlayer[];
  hasReplay: boolean;
}

export interface ProfileGamesPage {
  games: ProfileGame[];
  hasMore: boolean;
}

// One round of a match, from the player's side
export interface ReplaySeriesGame {
  id: string;
  // From 1
  round: number;
  status: GameOutcome;
}

export interface GameReplay {
  // The .bbr file in base64
  file: string;
  // The seat of the player whose game this is
  seat: number;
  // The rounds of the match this game was one of, in order; just this one for a single game
  series: ReplaySeriesGame[];
}

// One replay per board, all from the same game: `boardReplays` for a match, or one solo replay.
export function replayFile(
  mode: GameMode,
  playedAt: string,
  players: ReplayPlayer[],
  boards: Replay[],
): ReplayFile {
  const [first] = boards;
  if (!first || boards.length !== players.length) {
    throw new RangeError('A replay file needs one board per player');
  }
  const { rulesVersion, settings, seed, duration } = first;
  return {
    mode,
    playedAt,
    rulesVersion,
    settings,
    seed,
    duration,
    seats: boards.map((board, seat) => ({
      username: players[seat]?.username ?? '',
      registered: players[seat]?.registered ?? false,
      handling: board.handling,
      inputs: board.inputs,
    })),
  };
}

export function seatReplay(file: ReplayFile, seat: number): Replay {
  const board = file.seats[seat];
  if (!board) throw new RangeError(`This replay has no seat ${seat}`);
  const { rulesVersion, settings, seed, duration } = file;
  return { rulesVersion, settings, handling: board.handling, seed, inputs: board.inputs, duration };
}

export function replayFileName(file: ReplayFile, seat: number): string {
  const player = (file.seats[seat]?.username ?? 'replay').replace(/[^\w-]/g, '_');
  const time = file.playedAt.slice(0, 16).replace('T', '-').replace(':', '');
  return `blubbio-${file.mode}-${player}-${time}${REPLAY_FILE_EXTENSION}`;
}

export async function encodeReplayFile(file: ReplayFile, compress: Compress): Promise<Uint8Array> {
  const seats = file.seats.map((seat) => ({ ...seat, inputs: encodeInputs(seat.inputs) }));
  const body = await compress(JSON.stringify({ ...file, seats }));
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
  if (bytes[MAGIC.length] !== FORMAT_VERSION) {
    return { error: 'This replay is from a newer blubb.io. Reload the page to watch it.' };
  }
  try {
    const file = parseReplayBody(JSON.parse(await decompress(bytes.slice(MAGIC.length + 1))));
    return file ? { file } : BROKEN;
  } catch {
    return BROKEN;
  }
}

function isWhole(value: unknown, min: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= min;
}

function parseSeat(value: unknown): ReplaySeat | null {
  if (!isRecord(value)) return null;
  const { username, registered, handling, inputs } = value;
  if (typeof username !== 'string' || username.length > 64) return null;
  if (typeof registered !== 'boolean' || handlingError(handling) !== null) return null;
  const decoded = typeof inputs === 'string' ? decodeInputs(inputs, MAX_BOARD_INPUTS) : null;
  if (decoded === null) return null;
  return { username, registered, handling: handling as HandlingSettings, inputs: decoded };
}

// The settings are only checked for being an object: a file is only ever watched, and a board
// the engine can't play shows as an error in the viewer.
function parseReplayBody(value: unknown): ReplayFile | null {
  if (!isRecord(value)) return null;
  const { mode, playedAt, rulesVersion, settings, seed, duration, seats } = value;
  if (!isOneOf(GAME_MODES, mode) || typeof playedAt !== 'string' || !isRecord(settings)) {
    return null;
  }
  if (!isWhole(rulesVersion, 1) || !isWhole(seed, 0) || !isWhole(duration, 0)) return null;
  if (!Array.isArray(seats) || seats.length === 0 || seats.length > MAX_SEATS) return null;
  const parsed = seats.map(parseSeat);
  if (parsed.some((seat) => seat === null)) return null;
  return {
    mode,
    playedAt,
    rulesVersion,
    settings: settings as unknown as GameSettings,
    seed,
    duration,
    seats: parsed.filter((seat) => seat !== null),
  };
}
