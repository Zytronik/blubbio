import type { AttackRow, GameSettings, HandlingSettings } from '@blubbio/game';
import { isAdmin, isRegistered, type SessionUser } from './auth';
import { type SettingField, gameSettingsError, usesSetting } from './game-settings';
import type { GameMode } from './games';
import { isOneOf, isRecord, isWholeIn, parserFrom } from './guards';
import type { MatchEnd } from './match';

export const ROOM_LIMITS = {
  name: { max: 30 },
  // Everyone in the room: those who play and those who watch
  players: { min: 2, max: 8 },
  // Who plays a match: two until free-for-all targeting is designed
  seats: 2,
  // Round wins that take the match
  firstTo: { min: 1, max: 100 },
} as const;

export interface RoomSettings {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  firstTo: number;
}

// What a room plays: `standard` is versus, starting from ranked's settings; the others are races
// on one seed, from that mode's settings, where nobody sends garbage.
export const LOBBY_MODES = ['standard', 'sprint', 'highscore', 'survival'] as const;
export type LobbyMode = (typeof LOBBY_MODES)[number];

export function lobbyGameMode(mode: LobbyMode): GameMode {
  return mode === 'standard' ? 'versus' : mode;
}

// The host may change any setting the engine plays, lobby-only ones too.
export interface RoomGame {
  mode: LobbyMode;
  settings: GameSettings;
}

export function roomGameError(value: unknown): string | null {
  if (!isRecord(value) || !isOneOf(LOBBY_MODES, value['mode'])) return 'Choose a game mode.';
  return gameSettingsError(value['settings'], lobbyGameMode(value['mode']), 'lobby');
}

export const parseRoomGame = parserFrom<RoomGame>(roomGameError);

// A race sends no garbage, so it has no attack to set.
function isRace(mode: LobbyMode): boolean {
  return mode !== 'standard';
}

// The settings a room's host may change for what it plays
export function roomSetting(mode: LobbyMode, field: SettingField): boolean {
  return (
    field.scope !== 'fixed' &&
    usesSetting(field, lobbyGameMode(mode)) &&
    !(isRace(mode) && field.key === 'attack')
  );
}

function silent(row: AttackRow): AttackRow {
  return { ...row, rows: 0, perCombo: 0 };
}

// What a round plays: in a race every attack is silenced.
export function roundSettings({ mode, settings }: RoomGame): GameSettings {
  if (!isRace(mode)) return settings;
  const { attack } = settings;
  return {
    ...settings,
    attack: {
      bySize: attack.bySize.map(silent),
      burningBySize: attack.burningBySize.map(silent),
      perfectClear: 0,
      maxRows: 0,
    },
  };
}

export interface RoomPlayer {
  id: string;
  username: string;
  isGuest: boolean;
  connected: boolean;
  // While disconnected: the server time (ms) they must be back by, or they leave the room and
  // lose a match they're in.
  reconnectBy: number | null;
  // Aim speeds are part of the game, so everyone plays every board with its own.
  handling: HandlingSettings;
  // Plays the next match; otherwise watches it
  playing: boolean;
  // Ready for the next match; only players get ready.
  ready: boolean;
}

export type PlayerIdentity = Pick<RoomPlayer, 'id' | 'username' | 'isGuest'>;

export function playerIdentity({ id, username, role }: SessionUser): PlayerIdentity {
  return { id, username, isGuest: !isRegistered({ role }) };
}

type RoomStatus = 'waiting' | 'playing';

// Rounds until someone has won `firstTo`, then back to the room
export interface RoomSeries {
  // By seat
  playerIds: string[];
  wins: number[];
  // From 1
  round: number;
}

export interface Room {
  id: string;
  settings: RoomSettings;
  game: RoomGame;
  hostId: string;
  players: RoomPlayer[];
  status: RoomStatus;
  // Made by matchmaking for two players: nobody manages it, joins it or takes a seat.
  ranked: boolean;
  // While playing, and after the last round until the next start, for its score
  series: RoomSeries | null;
}

export interface RoomSummary {
  id: string;
  name: string;
  hostName: string;
  players: number;
  maxPlayers: number;
  status: RoomStatus;
}

export interface RoomCreateRequest {
  settings: RoomSettings;
  handling: HandlingSettings;
}

export interface RoomJoinRequest {
  roomId: string;
  handling: HandlingSettings;
}

export type RoomResult = { ok: true; room: Room } | { ok: false; error: string };
type RoomAck = (result: RoomResult) => void;

export interface RoomClientEvents {
  'rooms:watch': (ack: (rooms: RoomSummary[]) => void) => void;
  'rooms:unwatch': () => void;
  'room:create': (request: RoomCreateRequest, ack: RoomAck) => void;
  'room:join': (request: RoomJoinRequest, ack: RoomAck) => void;
  'room:leave': () => void;
  'room:settings': (settings: RoomSettings, ack: RoomAck) => void;
  // A mode starts from its own settings; then the host changes them.
  'room:mode': (mode: LobbyMode, ack: RoomAck) => void;
  'room:game': (game: RoomGame, ack: RoomAck) => void;
  'room:kick': (playerId: string, ack: RoomAck) => void;
  'room:host': (playerId: string, ack: RoomAck) => void;
  'room:start': (ack: RoomAck) => void;
  'room:end': (ack: RoomAck) => void;
  'room:handling': (handling: HandlingSettings) => void;
  'room:ready': (ready: boolean, ack: RoomAck) => void;
  'room:play': (playing: boolean, ack: RoomAck) => void;
}

export interface RoomServerEvents {
  'rooms:list': (rooms: RoomSummary[]) => void;
  'room:update': (room: Room | null) => void;
  'room:kicked': (roomName: string) => void;
}

export function defaultRoomSettings(hostName: string): RoomSettings {
  return {
    name: `${hostName}'s room`.slice(0, ROOM_LIMITS.name.max),
    maxPlayers: ROOM_LIMITS.players.max,
    isPrivate: false,
    firstTo: ROOM_LIMITS.firstTo.min,
  };
}

export function roomSettingsError(value: unknown): string | null {
  if (!isRecord(value)) return 'Room settings are missing.';
  const { name, maxPlayers, isPrivate, firstTo } = value;
  if (typeof name !== 'string' || name.trim() === '' || name.trim().length > ROOM_LIMITS.name.max) {
    return `Room names are 1–${ROOM_LIMITS.name.max} characters.`;
  }
  const { players, firstTo: rounds } = ROOM_LIMITS;
  if (!isWholeIn(maxPlayers, players)) {
    return `Rooms hold ${players.min} to ${players.max} players.`;
  }
  if (typeof isPrivate !== 'boolean') return 'Choose whether the room is private.';
  if (!isWholeIn(firstTo, rounds)) {
    return `A match goes to ${rounds.min} to ${rounds.max} won rounds.`;
  }
  return null;
}

export const parseRoomSettings = parserFrom<RoomSettings>(roomSettingsError);

export function seatedPlayers(room: Room): RoomPlayer[] {
  return room.players.filter((player) => player.playing);
}

// The seat that has won the match, if any; `wins` by seat
export function seriesWinner(wins: readonly number[], firstTo: number): number | null {
  const winner = wins.findIndex((won) => won >= firstTo);
  return winner === -1 ? null : winner;
}

// Another round, or the end with its winner: a seat, or null when the host ended it
export type SeriesNext =
  { over: false; series: RoomSeries } | { over: true; series: RoomSeries; winner: number | null };

// A knockout counts for its winner (a draw for no one) and ends the series once someone has won
// `firstTo`; a player leaving ends it for the other, the host ending it for no one.
export function afterRound(
  series: RoomSeries,
  firstTo: number,
  { winner, reason }: Pick<MatchEnd, 'winner' | 'reason'>,
): SeriesNext {
  if (reason !== 'knockout') return { over: true, series, winner };
  const wins = series.wins.map((won, seat) => (seat === winner ? won + 1 : won));
  const counted = { ...series, wins };
  const champion = seriesWinner(wins, firstTo);
  if (champion !== null) return { over: true, series: counted, winner: champion };
  return { over: false, series: { ...counted, round: series.round + 1 } };
}

// A player leaves the series, mid-round (`end`) or between rounds: the round's knockout still
// counts, and unless it decided the series, the other player wins it.
export function afterLeaving(
  series: RoomSeries,
  firstTo: number,
  playerId: string,
  end: Pick<MatchEnd, 'winner' | 'reason'> | null,
): SeriesNext {
  const next = end ? afterRound(series, firstTo, end) : null;
  if (next?.over) return next;
  const opponent = series.playerIds.findIndex((id) => id !== playerId);
  return { over: true, series: next?.series ?? series, winner: opponent === -1 ? null : opponent };
}

type RoomActor = Pick<SessionUser, 'id' | 'role'>;

// The host runs the room, and so does any admin in it.
export function canManageRoom(room: Room, actor: RoomActor): boolean {
  const { id } = actor;
  if (room.ranked) return false;
  return room.hostId === id || (isAdmin(actor) && room.players.some((player) => player.id === id));
}

// Every seat taken by a player who is ready
export function canStartGame(room: Room, actor: RoomActor): boolean {
  const seated = seatedPlayers(room);
  return (
    canManageRoom(room, actor) &&
    room.status === 'waiting' &&
    seated.length === ROOM_LIMITS.seats &&
    seated.every((player) => player.ready)
  );
}
