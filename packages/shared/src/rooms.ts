import { isRecord } from './guards';

export const ROOM_LIMITS = {
  name: { max: 30 },
  players: { min: 2, max: 8 },
} as const;

/** What the host can change while the room waits */
export interface RoomSettings {
  name: string;
  maxPlayers: number;
  /** Not listed: only joinable through its link */
  isPrivate: boolean;
}

export interface RoomPlayer {
  /** The session user's id: a user's id or `guest:<uuid>` */
  id: string;
  username: string;
  isGuest: boolean;
  /** `false` for a few seconds after their connection drops, before they're removed */
  connected: boolean;
}

export type RoomStatus = 'waiting' | 'playing';

export interface Room {
  /** Short code, also in the room's link */
  id: string;
  settings: RoomSettings;
  hostId: string;
  /** In the order they joined; the first one becomes host when the host leaves */
  players: RoomPlayer[];
  status: RoomStatus;
  /** The running game's seed, the same for every player; `null` while waiting */
  seed: number | null;
}

/** A public room in the room listing */
export interface RoomSummary {
  id: string;
  name: string;
  hostName: string;
  players: number;
  maxPlayers: number;
  status: RoomStatus;
}

export type RoomResult = { ok: true; room: Room } | { ok: false; error: string };
type RoomAck = (result: RoomResult) => void;

/** Socket events from the browser to the API */
export interface RoomClientEvents {
  /** Starts sending `rooms:list` whenever the listing changes; answers with the current one. */
  'rooms:watch': (ack: (rooms: RoomSummary[]) => void) => void;
  'rooms:unwatch': () => void;
  'room:create': (settings: RoomSettings, ack: RoomAck) => void;
  'room:join': (roomId: string, ack: RoomAck) => void;
  'room:leave': () => void;
  /** Host only, while waiting */
  'room:settings': (settings: RoomSettings, ack: RoomAck) => void;
  /** Host only */
  'room:kick': (playerId: string, ack: RoomAck) => void;
  /** Host only: hands the room to another player. */
  'room:host': (playerId: string, ack: RoomAck) => void;
  /** Host only, with at least two players */
  'room:start': (ack: RoomAck) => void;
  /** Host only: back to waiting. */
  'room:end': (ack: RoomAck) => void;
}

/** Socket events from the API to the browser */
export interface RoomServerEvents {
  'rooms:list': (rooms: RoomSummary[]) => void;
  /** The player's room after any change; `null` once they're no longer in one */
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

/** The message for invalid room settings, or `null` when they're fine */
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

export function isRoomHost(room: Room, playerId: string): boolean {
  return room.hostId === playerId;
}

export function canStartGame(room: Room, playerId: string): boolean {
  return (
    isRoomHost(room, playerId) &&
    room.status === 'waiting' &&
    room.players.length >= ROOM_LIMITS.players.min
  );
}
