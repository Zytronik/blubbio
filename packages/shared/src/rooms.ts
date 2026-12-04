import type { HandlingSettings } from '@blubbio/game';
import type { SoloMode } from './games';
import type { SessionUser } from './auth';
import { isRecord } from './guards';

export const ROOM_LIMITS = {
  name: { max: 30 },
  // Two until free-for-all targeting is designed
  players: { min: 2, max: 2 },
} as const;

export interface RoomSettings {
  name: string;
  maxPlayers: number;
  isPrivate: boolean;
}

export interface RoomPlayer {
  id: string;
  username: string;
  isGuest: boolean;
  connected: boolean;
  // Aim speeds are part of the game, so everyone plays every board with its own.
  handling: HandlingSettings;
}

type RoomStatus = 'waiting' | 'playing';

export interface Room {
  id: string;
  settings: RoomSettings;
  hostId: string;
  players: RoomPlayer[];
  status: RoomStatus;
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
  // A solo game in this tab, for the admin's list of running games.
  'game:start': (mode: SoloMode) => void;
  'game:end': () => void;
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
  };
}

export function roomSettingsError(value: unknown): string | null {
  if (!isRecord(value)) return 'Room settings are missing.';
  const { name, maxPlayers, isPrivate } = value;
  if (typeof name !== 'string' || name.trim() === '' || name.trim().length > ROOM_LIMITS.name.max) {
    return `Room names are 1–${ROOM_LIMITS.name.max} characters.`;
  }
  const { min, max } = ROOM_LIMITS.players;
  const validSize =
    typeof maxPlayers === 'number' &&
    Number.isInteger(maxPlayers) &&
    maxPlayers >= min &&
    maxPlayers <= max;
  if (!validSize) return `Rooms hold ${min} to ${max} players.`;
  if (typeof isPrivate !== 'boolean') return 'Choose whether the room is private.';
  return null;
}

type RoomActor = Pick<SessionUser, 'id' | 'role'>;

// The host runs the room, and so does any admin in it.
export function canManageRoom(room: Room, { id, role }: RoomActor): boolean {
  return (
    room.hostId === id || (role === 'admin' && room.players.some((player) => player.id === id))
  );
}

export function canStartGame(room: Room, actor: RoomActor): boolean {
  return (
    canManageRoom(room, actor) &&
    room.status === 'waiting' &&
    room.players.length >= ROOM_LIMITS.players.min
  );
}
