import type { AttackRow, GameSettings, HandlingSettings } from '@blubbio/game';
import { isAdmin, isRegistered, type SessionUser } from './auth';
import { type SettingField, gameSettingsError, usesSetting } from './game-settings';
import type { GameMode } from './games';
import { isOneOf, isRecord, isWholeIn, parserFrom } from './guards';
import type { MatchEnd } from './match';
import type { RankId } from './ranked';
import type { Ms } from '@blubbio/game';
import type { BySeat } from './units';

export const ROUND_PAUSE_MS: Ms = 4000;

export const ROOM_LIMITS = {
  name: { max: 30 },
  players: { min: 2, max: 8 },
  seats: 2,
  firstTo: { min: 1, max: 100 },
} as const;

export interface RoomSettings {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
  firstTo: number;
}

export const LOBBY_MODES = ['standard', 'sprint', 'highscore', 'survival'] as const;
export type LobbyMode = (typeof LOBBY_MODES)[number];

export function lobbyGameMode(mode: LobbyMode): GameMode {
  return mode === 'standard' ? 'versus' : mode;
}

export interface RoomGame {
  mode: LobbyMode;
  settings: GameSettings;
}

export function roomGameError(value: unknown): string | null {
  if (!isRecord(value) || !isOneOf(LOBBY_MODES, value['mode'])) return 'Choose a game mode.';
  return gameSettingsError(value['settings'], lobbyGameMode(value['mode']), 'lobby');
}

export const parseRoomGame = parserFrom<RoomGame>(roomGameError, { mode: true, settings: true });

function isRace(mode: LobbyMode): boolean {
  return mode !== 'standard';
}

export function roomSetting(mode: LobbyMode, field: SettingField): boolean {
  return (
    field.scope !== 'fixed' &&
    usesSetting(field, lobbyGameMode(mode)) &&
    !(isRace(mode) && field.key === 'attack')
  );
}

function silent(row: AttackRow): AttackRow {
  return { ...row, rows: 0, perCombo: 0, maxRows: 0 };
}

export function roundSettings({ mode, settings }: RoomGame): GameSettings {
  if (!isRace(mode)) return settings;
  const { attack } = settings;
  return {
    ...settings,
    attack: {
      bySize: attack.bySize.map(silent),
      burningBySize: attack.burningBySize.map(silent),
      perfectClear: 0,
    },
  };
}

export type GlobalPlaces = Readonly<Record<LobbyMode, number | null>>;

export const NO_PLACES: GlobalPlaces = {
  standard: null,
  sprint: null,
  highscore: null,
  survival: null,
};

export type PlayerStanding = Pick<RoomPlayer, 'rank' | 'places'>;

export interface RoomPlayer {
  id: string;
  username: string;
  isGuest: boolean;
  country: string | null;
  rank: RankId | null;
  places: GlobalPlaces;
  connected: boolean;
  reconnectBy: Ms | null;
  handling: HandlingSettings;
  playing: boolean;
  ready: boolean;
}

export type PlayerIdentity = Pick<RoomPlayer, 'id' | 'username' | 'isGuest'>;

export function playerIdentity({ id, username, role }: SessionUser): PlayerIdentity {
  return { id, username, isGuest: !isRegistered({ role }) };
}

type RoomStatus = 'waiting' | 'playing';

export interface RoomSeries {
  playerIds: BySeat<string>;
  wins: number[];
  round: number;
}

export interface Room {
  id: string;
  settings: RoomSettings;
  game: RoomGame;
  hostId: string;
  players: RoomPlayer[];
  status: RoomStatus;
  ranked: boolean;
  season: number | null;
  series: RoomSeries | null;
}

export interface ListedPlayer {
  username: string;
  rank: RankId | null;
  playing: boolean;
  host: boolean;
}

export interface RoomSummary {
  id: string;
  name: string;
  mode: LobbyMode;
  players: ListedPlayer[];
  maxPlayers: number;
  status: RoomStatus;
}

export function roomJoinable({ status, players, maxPlayers }: RoomSummary): boolean {
  return status === 'waiting' && players.length < maxPlayers;
}

export interface RoomCreateRequest {
  settings: RoomSettings;
  handling: HandlingSettings;
}

export interface RoomJoinRequest {
  roomId: string;
  handling: HandlingSettings;
  watching?: boolean;
}

export type RoomResult = { ok: true; room: Room } | { ok: false; error: string };
type RoomAck = (result: RoomResult) => void;

export interface RoomClientEvents {
  'rooms:watch': (ack: (rooms: RoomSummary[]) => void) => void;
  'rooms:unwatch': () => void;
  'room:create': (request: RoomCreateRequest, ack: RoomAck) => void;
  'room:join': (request: RoomJoinRequest, ack: RoomAck) => void;
  'room:leave': () => void;
  'room:settings': (changes: Partial<RoomSettings>, ack: RoomAck) => void;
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

export const parseRoomSettings = parserFrom<RoomSettings>(roomSettingsError, {
  name: true,
  maxPlayers: true,
  isPrivate: true,
  firstTo: true,
});

export function seatedPlayers(room: Room): RoomPlayer[] {
  return room.players.filter((player) => player.playing);
}

export function seriesWinner(wins: readonly number[], firstTo: number): number | null {
  const winner = wins.findIndex((won) => won >= firstTo);
  return winner === -1 ? null : winner;
}

export type SeriesNext =
  { over: false; series: RoomSeries } | { over: true; series: RoomSeries; winner: number | null };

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

export function canManageRoom(room: Room, actor: RoomActor): boolean {
  const { id } = actor;
  if (room.ranked) return false;
  return room.hostId === id || (isAdmin(actor) && room.players.some((player) => player.id === id));
}

export function canStartGame(room: Room, actor: RoomActor): boolean {
  const seated = seatedPlayers(room);
  return (
    canManageRoom(room, actor) &&
    room.status === 'waiting' &&
    seated.length === ROOM_LIMITS.seats &&
    seated.every((player) => player.ready)
  );
}
