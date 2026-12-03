import { Injectable } from '@nestjs/common';
import type { HandlingSettings } from '@blubbio/game';
import {
  ROOM_LIMITS,
  canManageRoom,
  canStartGame,
  type AdminRoom,
  type Room,
  type RoomPlayer,
  type RoomResult,
  type RoomSettings,
  type RoomSummary,
  type SessionUser,
} from '@blubbio/shared';
import { randomInt } from 'node:crypto';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;

function fail(error: string): RoomResult {
  return { ok: false, error };
}

function succeed(room: Room): RoomResult {
  return { ok: true, room };
}

@Injectable()
export class RoomsService {
  private readonly rooms = new Map<string, Room>();
  private readonly roomOf = new Map<string, string>();
  private readonly kicked = new Map<string, Set<string>>();
  private readonly createdAt = new Map<string, Date>();
  private readonly gameStartedAt = new Map<string, Date>();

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

  // Every room, private ones too.
  adminRooms(): AdminRoom[] {
    return [...this.rooms.values()].map((room) => ({
      ...room,
      createdAt: (this.createdAt.get(room.id) ?? new Date()).toISOString(),
      gameStartedAt: this.gameStartedAt.get(room.id)?.toISOString() ?? null,
      kicked: this.kicked.get(room.id)?.size ?? 0,
    }));
  }

  create(player: RoomPlayer, settings: RoomSettings): Room {
    const room: Room = {
      id: this.newRoomId(),
      settings: { ...settings, name: settings.name.trim() },
      hostId: player.id,
      players: [player],
      status: 'waiting',
    };
    this.rooms.set(room.id, room);
    this.kicked.set(room.id, new Set());
    this.createdAt.set(room.id, new Date());
    this.roomOf.set(player.id, room.id);
    return room;
  }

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

  leave(playerId: string): { roomId: string; room: Room | null } | null {
    const room = this.roomFor(playerId);
    if (!room) return null;
    this.roomOf.delete(playerId);
    room.players = room.players.filter((player) => player.id !== playerId);
    const [first] = room.players;
    if (!first) {
      this.rooms.delete(room.id);
      this.kicked.delete(room.id);
      this.createdAt.delete(room.id);
      this.gameStartedAt.delete(room.id);
      return { roomId: room.id, room: null };
    }
    if (room.hostId === playerId) room.hostId = first.id;
    return { roomId: room.id, room };
  }

  setConnected(playerId: string, connected: boolean): Room | null {
    const room = this.roomFor(playerId);
    const player = room?.players.find((member) => member.id === playerId);
    if (player) player.connected = connected;
    return room;
  }

  setHandling(playerId: string, handling: HandlingSettings): Room | null {
    const room = this.roomFor(playerId);
    const player = room?.players.find((member) => member.id === playerId);
    if (player) player.handling = handling;
    return room;
  }

  updateSettings(actor: SessionUser, settings: RoomSettings): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can change the settings.');
    if (room.status !== 'waiting') return fail('Settings can only change between games.');
    if (settings.maxPlayers < room.players.length) {
      return fail(`There are already ${room.players.length} players in the room.`);
    }
    room.settings = { ...settings, name: settings.name.trim() };
    return succeed(room);
  }

  kick(actor: SessionUser, playerId: string): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can kick players.');
    if (room.status !== 'waiting') return fail('Players can only be kicked between games.');
    if (playerId === actor.id) return fail("You can't kick yourself; leave the room instead.");
    if (!room.players.some((player) => player.id === playerId)) return fail('That player left.');
    this.kicked.get(room.id)?.add(playerId);
    this.leave(playerId);
    return succeed(room);
  }

  makeHost(actor: SessionUser, playerId: string): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can hand over the room.');
    if (!room.players.some((player) => player.id === playerId)) return fail('That player left.');
    room.hostId = playerId;
    return succeed(room);
  }

  start(actor: SessionUser): RoomResult {
    const room = this.roomFor(actor.id);
    if (!room || !canStartGame(room, actor)) {
      return fail(`The host starts the game once there are ${ROOM_LIMITS.players.min} players.`);
    }
    room.status = 'playing';
    this.gameStartedAt.set(room.id, new Date());
    return succeed(room);
  }

  end(actor: SessionUser): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can end the game.');
    this.stopGame(room);
    return succeed(room);
  }

  // The match is over: back to the lobby.
  finish(roomId: string): Room | null {
    const room = this.rooms.get(roomId);
    if (room) this.stopGame(room);
    return room ?? null;
  }

  private stopGame(room: Room): void {
    room.status = 'waiting';
    this.gameStartedAt.delete(room.id);
  }

  private managedRoom(actor: SessionUser): Room | null {
    const room = this.roomFor(actor.id);
    return room && canManageRoom(room, actor) ? room : null;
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
