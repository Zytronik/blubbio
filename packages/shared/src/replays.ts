import {
  type GameInput,
  GAME_OUTCOMES,
  GAME_RULES_VERSION,
  type GameSummary,
  type GameSettings,
  type HandlingSettings,
  type PlayStats,
  type Replay,
  SPRINT_SETTINGS,
  decodeInputs,
  encodeInputs,
  summarizeReplay,
} from '@blubbio/game';
import { GAME_MODES, type GameMode, MAX_GAME_INPUTS } from './games';
import { RAINBOW_LIMITS, parsePlayedSettings } from './game-settings';
import { isOneOf, isRecord, isWholeIn } from './guards';
import { parseHandling } from './settings';
import type { Ms, Tenths } from '@blubbio/game';
import type { BySeat, IsoTime } from './units';

export const REPLAY_FILE_EXTENSION = '.bbr';
export const REPLAY_FILE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_GAMES_PAGE_SIZE = 20;
export const DELETED_PLAYER = 'Deleted player';

const MAGIC = [0x42, 0x42, 0x52];
const FORMAT_VERSION = 2;
const MAX_SEATS = 1000;
const MAX_ROUNDS = 1000;
const MAX_BOARD_INPUTS = 2 * MAX_GAME_INPUTS;

export interface ReplayPlayer {
  username: string;
  registered: boolean;
}

export interface ReplayBoard {
  handling: HandlingSettings;
  inputs: GameInput[];
  rainbow?: Tenths;
}

export interface ReplayRound {
  seed: number;
  duration: number;
  winner: number | null;
  boards: BySeat<ReplayBoard>;
}

export interface ReplayFile {
  mode: GameMode;
  playedAt: string;
  rulesVersion: number;
  settings: GameSettings;
  players: BySeat<ReplayPlayer>;
  rounds: ReplayRound[];
}

export type Compress = (text: string) => Promise<Uint8Array>;
export type Decompress = (bytes: Uint8Array) => Promise<string>;

export type ReplayFileResult = { file: ReplayFile } | { error: string };

export const GAME_RESULTS = [...GAME_OUTCOMES, 'ended'] as const;
export type GameResult = (typeof GAME_RESULTS)[number];

export const PROFILE_GAMES_MODES = [...GAME_MODES, 'ranked'] as const;
export type ProfileGamesMode = (typeof PROFILE_GAMES_MODES)[number];

export interface ProfileGamesQuery {
  mode?: ProfileGamesMode;
  season?: number;
  before?: IsoTime;
}

export interface ProfileGame {
  id: string;
  mode: GameMode;
  status: GameResult;
  duration: number;
  stats: PlayStats;
  headStart: Ms;
  playedAt: string;
  opponents: ReplayPlayer[];
  score: number[];
  ratingChange: number | null;
  hasReplay: boolean;
}

export interface ProfileGamesPage {
  games: ProfileGame[];
  hasMore: boolean;
}

export interface GameReplay {
  file: string;
  seat: number;
}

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

export function seatReplay(file: ReplayFile, round: number, seat: number): Replay {
  const played = file.rounds[round];
  const board = played?.boards[seat];
  if (!played || !board) throw new RangeError(`This replay has no round ${round} seat ${seat}`);
  const { rulesVersion, settings } = file;
  const { seed, duration } = played;
  const { handling, inputs, rainbow } = board;
  return { rulesVersion, settings, handling, seed, inputs, duration, rainbow };
}

export interface ReplayBoardSummary {
  player: ReplayPlayer | null;
  summary: GameSummary | null;
}

export interface ReplayRoundSummary {
  winner: number | null;
  duration: number;
  boards: ReplayBoardSummary[];
}

export function summarizeRounds(file: ReplayFile): ReplayRoundSummary[] {
  const playable = file.rulesVersion === GAME_RULES_VERSION;
  return file.rounds.map(({ winner, duration, boards }, round) => ({
    winner,
    duration,
    boards: boards.map((_, seat) => ({
      player: file.players[seat] ?? null,
      summary: playable ? summarizeReplay(seatReplay(file, round, seat)) : null,
    })),
  }));
}

export function roundWins(file: Pick<ReplayFile, 'players' | 'rounds'>): number[] {
  return file.players.map((_, seat) => file.rounds.filter((round) => round.winner === seat).length);
}

export function matchDuration(file: Pick<ReplayFile, 'rounds'>): number {
  return file.rounds.reduce((total, round) => total + round.duration, 0);
}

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
  return isWholeIn(value, { min, max: Number.MAX_SAFE_INTEGER });
}

function parsePlayer(value: unknown): ReplayPlayer | null {
  if (!isRecord(value)) return null;
  const { username, registered } = value;
  if (typeof username !== 'string' || username.length > 64) return null;
  return typeof registered === 'boolean' ? { username, registered } : null;
}

function parseBoard(value: unknown): ReplayBoard | null {
  if (!isRecord(value)) return null;
  const { inputs, rainbow } = value;
  const handling = parseHandling(value['handling']);
  if (!handling.ok) return null;
  const meter = { min: 0, max: RAINBOW_LIMITS.full.max };
  if (rainbow !== undefined && !isWholeIn(rainbow, meter)) return null;
  const decoded = typeof inputs === 'string' ? decodeInputs(inputs, MAX_BOARD_INPUTS) : null;
  if (decoded === null) return null;
  return {
    handling: handling.value,
    inputs: decoded,
    ...(isWholeIn(rainbow, meter) && { rainbow }),
  };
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

function parseHeader(
  value: Record<string, unknown>,
): Omit<ReplayFile, 'players' | 'rounds'> | null {
  const { mode, playedAt, rulesVersion, settings } = value;
  if (!isOneOf(GAME_MODES, mode) || typeof playedAt !== 'string' || !isRecord(settings)) {
    return null;
  }
  if (!isWhole(rulesVersion, 1)) return null;
  if (rulesVersion !== GAME_RULES_VERSION) {
    return { mode, playedAt, rulesVersion, settings: otherRulesSettings(settings) };
  }
  const parsed = parsePlayedSettings(settings);
  return parsed.ok ? { mode, playedAt, rulesVersion, settings: parsed.value } : null;
}

function otherRulesSettings(settings: Record<string, unknown>): GameSettings {
  const added = {
    burning: { perBag: 0, everyBags: 1, multiplier: 200 },
    rainbow: null,
    aimLength: SPRINT_SETTINGS.aimLength,
    landingBubble: 100,
    perfectClearRows: 0,
  };
  return { ...added, ...settings } as unknown as GameSettings;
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

function parseVersion1(value: unknown): ReplayFile | null {
  if (!isRecord(value)) return null;
  const header = parseHeader(value);
  const { seats, seed, duration } = value;
  const players = parseAll(seats, MAX_SEATS, parsePlayer);
  if (!header || !players) return null;
  const round = parseRound({ seed, duration, winner: null, boards: seats }, players.length);
  return round && { ...header, players, rounds: [round] };
}
