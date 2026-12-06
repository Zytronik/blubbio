import type { HandlingSettings } from '@blubbio/game';
import { isAdmin, isRegistered, type SessionUser } from './auth';
import { isRecord, isWholeIn } from './guards';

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

export function seatedPlayers(room: Room): RoomPlayer[] {
  return room.players.filter((player) => player.playing);
}

// The seat that has won the match, if any; `wins` by seat
export function seriesWinner(wins: readonly number[], firstTo: number): number | null {
  const winner = wins.findIndex((won) => won >= firstTo);
  return winner === -1 ? null : winner;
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
