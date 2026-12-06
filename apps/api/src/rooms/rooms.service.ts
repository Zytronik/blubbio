import { Injectable } from '@nestjs/common';
import type { HandlingSettings } from '@blubbio/game';
import {
  RANKED_FIRST_TO,
  ROOM_LIMITS,
  canManageRoom,
  canStartGame,
  seatedPlayers,
  seriesWinner,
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

  get(roomId: string): Room | null {
    return this.rooms.get(roomId) ?? null;
  }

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

  // Seated in a match that's on; only ranked ones when asked
  playersInMatches(rankedOnly = false): number {
    return [...this.rooms.values()]
      .filter((room) => room.status === 'playing' && (room.ranked || !rankedOnly))
      .reduce((count, room) => count + seatedPlayers(room).length, 0);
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
      players: [{ ...player, playing: true }],
      status: 'waiting',
      ranked: false,
      series: null,
    };
    this.add(room);
    return room;
  }

  // Seated, ready and already playing: matchmaking starts it.
  createRanked(players: [RoomPlayer, RoomPlayer]): Room {
    const seated = players.map((player) => ({ ...player, playing: true, ready: true }));
    const playerIds = seated.map((player) => player.id);
    const room: Room = {
      id: this.newRoomId(),
      settings: { name: 'Ranked match', maxPlayers: 2, isPrivate: true, firstTo: RANKED_FIRST_TO },
      hostId: players[0].id,
      players: seated,
      status: 'playing',
      ranked: true,
      series: { playerIds, wins: [0, 0], round: 1 },
    };
    this.add(room);
    this.gameStartedAt.set(room.id, new Date());
    return room;
  }

  join(player: RoomPlayer, roomId: string): RoomResult {
    const room = this.rooms.get(roomId.toUpperCase());
    if (!room) return fail("This room doesn't exist anymore.");
    if (room.ranked) return fail('Ranked matches are only for their two players.');
    if (this.kicked.get(room.id)?.has(player.id)) return fail('You were kicked from this room.');
    if (room.players.length >= room.settings.maxPlayers) return fail('This room is full.');
    // A free seat is taken; otherwise, or while a match is on, the new player watches.
    const seatFree = seatedPlayers(room).length < ROOM_LIMITS.seats;
    room.players.push({ ...player, playing: room.status === 'waiting' && seatFree });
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

  setConnected(playerId: string, reconnectBy: number | null): Room | null {
    const membership = this.member(playerId);
    if (membership) {
      membership.player.connected = reconnectBy === null;
      membership.player.reconnectBy = reconnectBy;
    }
    return membership?.room ?? null;
  }

  setHandling(playerId: string, handling: HandlingSettings): Room | null {
    const membership = this.member(playerId);
    if (membership) membership.player.handling = handling;
    return membership?.room ?? null;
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

  setReady(playerId: string, ready: boolean): RoomResult {
    const { room, player } = this.member(playerId) ?? {};
    if (!room || !player) return fail("You're not in a room.");
    if (room.ranked) return fail('A ranked match starts by itself.');
    if (room.status !== 'waiting') return fail('The match is already on.');
    if (!player.playing) return fail('Take a seat to play first.');
    player.ready = ready;
    return succeed(room);
  }

  setPlaying(playerId: string, playing: boolean): RoomResult {
    const { room, player } = this.member(playerId) ?? {};
    if (!room || !player) return fail("You're not in a room.");
    if (room.ranked) return fail('Both players of a ranked match play it.');
    if (room.status !== 'waiting') return fail('Switch between matches.');
    if (playing && !player.playing && seatedPlayers(room).length >= ROOM_LIMITS.seats) {
      return fail(`Only ${ROOM_LIMITS.seats} play a match; the others watch.`);
    }
    player.playing = playing;
    player.ready = false;
    return succeed(room);
  }

  start(actor: SessionUser): RoomResult {
    const room = this.roomFor(actor.id);
    if (!room || !canStartGame(room, actor)) {
      return fail(`The host starts the match once ${ROOM_LIMITS.seats} players are ready.`);
    }
    const playerIds = seatedPlayers(room).map((player) => player.id);
    room.status = 'playing';
    room.series = { playerIds, wins: playerIds.map(() => 0), round: 1 };
    this.gameStartedAt.set(room.id, new Date());
    return succeed(room);
  }

  // The players of the series' next round, by seat; null when one of them is gone.
  seriesPlayers(roomId: string): RoomPlayer[] | null {
    const room = this.rooms.get(roomId);
    const ids = room?.status === 'playing' ? room.series?.playerIds : undefined;
    if (!room || !ids) return null;
    const players = ids.map((id) => room.players.find((player) => player.id === id));
    return players.every((player) => player !== undefined) ? players : null;
  }

  // The seat that has won the series, if any
  seriesWinner(roomId: string): number | null {
    const room = this.rooms.get(roomId);
    return room?.series ? seriesWinner(room.series.wins, room.settings.firstTo) : null;
  }

  // The seat of the player the series was against, for when this one leaves it
  opponentSeat(roomId: string, playerId: string): number | null {
    const seat = this.rooms.get(roomId)?.series?.playerIds.findIndex((id) => id !== playerId);
    return seat === undefined || seat === -1 ? null : seat;
  }

  // Counts a round; returns whether the series goes on.
  recordRound(roomId: string, winner: number | null): boolean {
    const room = this.rooms.get(roomId);
    const series = room?.series;
    if (!room || !series || room.status !== 'playing') return false;
    if (winner !== null) series.wins[winner] = (series.wins[winner] ?? 0) + 1;
    if (seriesWinner(series.wins, room.settings.firstTo) !== null) return false;
    series.round++;
    this.gameStartedAt.set(room.id, new Date());
    return true;
  }

  isInSeries(roomId: string, playerId: string): boolean {
    const room = this.rooms.get(roomId);
    return room?.status === 'playing' && (room.series?.playerIds.includes(playerId) ?? false);
  }

  // Ended by the host: the series has no result.
  end(actor: SessionUser): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can end the game.');
    this.stopGame(room);
    room.series = null;
    return succeed(room);
  }

  // The series is over: back to the lobby, its score kept for the room to show.
  finish(roomId: string): Room | null {
    const room = this.rooms.get(roomId);
    if (room) this.stopGame(room);
    return room ?? null;
  }

  private add(room: Room): void {
    this.rooms.set(room.id, room);
    this.kicked.set(room.id, new Set());
    this.createdAt.set(room.id, new Date());
    for (const player of room.players) this.roomOf.set(player.id, room.id);
  }

  private stopGame(room: Room): void {
    room.status = 'waiting';
    this.gameStartedAt.delete(room.id);
    for (const player of room.players) player.ready = false;
  }

  private member(playerId: string): { room: Room; player: RoomPlayer } | null {
    const room = this.roomFor(playerId);
    const player = room?.players.find((member) => member.id === playerId);
    return room && player ? { room, player } : null;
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
