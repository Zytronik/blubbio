import { Injectable } from '@nestjs/common';
import {
  ROOM_LIMITS,
  canStartGame,
  isRoomHost,
  type Room,
  type RoomPlayer,
  type RoomResult,
  type RoomSettings,
  type RoomSummary,
} from '@blubbio/shared';
import { randomInt } from 'node:crypto';

/** Without 0/O and 1/I/L, so a code read out loud can't be mistyped. */
const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;

function fail(error: string): RoomResult {
  return { ok: false, error };
}

function succeed(room: Room): RoomResult {
  return { ok: true, room };
}

/**
 * Every room, in memory: rooms only last while their players are online, and the API runs as one
 * container. Each player is in one room at most.
 */
@Injectable()
export class RoomsService {
  private readonly rooms = new Map<string, Room>();
  private readonly roomOf = new Map<string, string>();
  /** Per room: players the host kicked, who can't come back */
  private readonly kicked = new Map<string, Set<string>>();

  roomFor(playerId: string): Room | null {
    const roomId = this.roomOf.get(playerId);
    return roomId === undefined ? null : (this.rooms.get(roomId) ?? null);
  }

  publicRooms(): RoomSummary[] {
    return [...this.rooms.values()]
      .filter((room) => !room.settings.isPrivate)
      .map((room) => ({
        id: room.id,
        name: room.settings.name,
        hostName: room.players.find((player) => player.id === room.hostId)?.username ?? '',
        players: room.players.length,
        maxPlayers: room.settings.maxPlayers,
        status: room.status,
      }));
  }

  /** The player must have left any other room first. */
  create(player: RoomPlayer, settings: RoomSettings): Room {
    const room: Room = {
      id: this.newRoomId(),
      settings: { ...settings, name: settings.name.trim() },
      hostId: player.id,
      players: [player],
      status: 'waiting',
      seed: null,
    };
    this.rooms.set(room.id, room);
    this.kicked.set(room.id, new Set());
    this.roomOf.set(player.id, room.id);
    return room;
  }

  /** The player must have left any other room first. */
  join(player: RoomPlayer, roomId: string): RoomResult {
    const room = this.rooms.get(roomId.toUpperCase());
    if (!room) return fail("This room doesn't exist anymore.");
    if (this.kicked.get(room.id)?.has(player.id)) return fail('You were kicked from this room.');
    if (room.status === 'playing') return fail('This room is playing. Join when the game is over.');
    if (room.players.length >= room.settings.maxPlayers) return fail('This room is full.');
    room.players.push(player);
    this.roomOf.set(player.id, room.id);
    return succeed(room);
  }

  /**
   * Takes the player out of their room. The first remaining player becomes host if the host left;
   * an empty room closes (`room: null`).
   */
  leave(playerId: string): { roomId: string; room: Room | null } | null {
    const room = this.roomFor(playerId);
    if (!room) return null;
    this.roomOf.delete(playerId);
    room.players = room.players.filter((player) => player.id !== playerId);
    const [first] = room.players;
    if (!first) {
      this.rooms.delete(room.id);
      this.kicked.delete(room.id);
      return { roomId: room.id, room: null };
    }
    if (room.hostId === playerId) room.hostId = first.id;
    return { roomId: room.id, room };
  }

  /** Marks a player's connection; their room, if they're in one */
  setConnected(playerId: string, connected: boolean): Room | null {
    const room = this.roomFor(playerId);
    const player = room?.players.find((member) => member.id === playerId);
    if (player) player.connected = connected;
    return room;
  }

  updateSettings(hostId: string, settings: RoomSettings): RoomResult {
    const room = this.hostedRoom(hostId);
    if (!room) return fail('Only the host can change the settings.');
    if (room.status !== 'waiting') return fail('Settings can only change between games.');
    if (settings.maxPlayers < room.players.length) {
      return fail(`There are already ${room.players.length} players in the room.`);
    }
    room.settings = { ...settings, name: settings.name.trim() };
    return succeed(room);
  }

  kick(hostId: string, playerId: string): RoomResult {
    const room = this.hostedRoom(hostId);
    if (!room) return fail('Only the host can kick players.');
    if (playerId === hostId) return fail("You can't kick yourself; leave the room instead.");
    if (!room.players.some((player) => player.id === playerId)) return fail('That player left.');
    this.kicked.get(room.id)?.add(playerId);
    this.leave(playerId);
    return succeed(room);
  }

  makeHost(hostId: string, playerId: string): RoomResult {
    const room = this.hostedRoom(hostId);
    if (!room) return fail('Only the host can hand over the room.');
    if (!room.players.some((player) => player.id === playerId)) return fail('That player left.');
    room.hostId = playerId;
    return succeed(room);
  }

  start(hostId: string): RoomResult {
    const room = this.roomFor(hostId);
    if (!room || !canStartGame(room, hostId)) {
      return fail(`The host starts the game once there are ${ROOM_LIMITS.players.min} players.`);
    }
    room.status = 'playing';
    room.seed = randomInt(2 ** 32);
    return succeed(room);
  }

  end(hostId: string): RoomResult {
    const room = this.hostedRoom(hostId);
    if (!room) return fail('Only the host can end the game.');
    room.status = 'waiting';
    room.seed = null;
    return succeed(room);
  }

  private hostedRoom(playerId: string): Room | null {
    const room = this.roomFor(playerId);
    return room && isRoomHost(room, playerId) ? room : null;
  }

  private newRoomId(): string {
    for (;;) {
      const id = Array.from(
        { length: ROOM_CODE_LENGTH },
        () => ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)],
      ).join('');
      if (!this.rooms.has(id)) return id;
    }
  }
}
