import { Injectable } from '@nestjs/common';
import type { HandlingSettings } from '@blubbio/game';
import {
  RANKED_FIRST_TO,
  ROOM_LIMITS,
  canManageRoom,
  canStartGame,
  afterLeaving,
  afterRound,
  seatedPlayers,
  type AdminRoom,
  type MatchEnd,
  type Room,
  type RoomPlayer,
  type RoomResult,
  type RoomSeries,
  type RoomGame,
  type RoomSettings,
  type RoomSummary,
  type SeriesNext,
  type SessionUser,
} from '@blubbio/shared';
import { randomInt } from 'node:crypto';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;

type RoundEnd = Pick<MatchEnd, 'winner' | 'reason'>;

// A room and what only the server and the admin pages know about it
interface Entry {
  room: Room;
  // Players who can't come back
  kicked: Set<string>;
  createdAt: Date;
  // While a match is on: when its current round began
  gameStartedAt: Date | null;
}

function fail(error: string): RoomResult {
  return { ok: false, error };
}

function succeed(room: Room): RoomResult {
  return { ok: true, room };
}

@Injectable()
export class RoomsService {
  private readonly entries = new Map<string, Entry>();
  private readonly roomOf = new Map<string, string>();

  get(roomId: string): Room | null {
    return this.entries.get(roomId)?.room ?? null;
  }

  roomFor(playerId: string): Room | null {
    const roomId = this.roomOf.get(playerId);
    return roomId === undefined ? null : this.get(roomId);
  }

  publicRooms(): RoomSummary[] {
    return this.allRooms()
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
    return this.allRooms()
      .filter((room) => room.status === 'playing' && (room.ranked || !rankedOnly))
      .reduce((count, room) => count + seatedPlayers(room).length, 0);
  }

  // Every room, private ones too.
  adminRooms(): AdminRoom[] {
    return [...this.entries.values()].map(({ room, createdAt, gameStartedAt, kicked }) => ({
      ...room,
      createdAt: createdAt.toISOString(),
      gameStartedAt: gameStartedAt?.toISOString() ?? null,
      kicked: kicked.size,
    }));
  }

  create(player: RoomPlayer, settings: RoomSettings, game: RoomGame): Room {
    const room: Room = {
      id: this.newRoomId(),
      settings: { ...settings, name: settings.name.trim() },
      game,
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
  createRanked(players: [RoomPlayer, RoomPlayer], game: RoomGame): Room {
    const seated = players.map((player) => ({ ...player, playing: true, ready: true }));
    const playerIds = seated.map((player) => player.id);
    const room: Room = {
      id: this.newRoomId(),
      settings: { name: 'Ranked match', maxPlayers: 2, isPrivate: true, firstTo: RANKED_FIRST_TO },
      game,
      hostId: players[0].id,
      players: seated,
      status: 'playing',
      ranked: true,
      series: { playerIds, wins: [0, 0], round: 1 },
    };
    this.add(room).gameStartedAt = new Date();
    return room;
  }

  join(player: RoomPlayer, roomId: string): RoomResult {
    const entry = this.entries.get(roomId.toUpperCase());
    if (!entry) return fail("This room doesn't exist anymore.");
    const { room } = entry;
    if (room.ranked) return fail('Ranked matches are only for their two players.');
    if (entry.kicked.has(player.id)) return fail('You were kicked from this room.');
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
      this.entries.delete(room.id);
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

  updateGame(actor: SessionUser, game: RoomGame): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can change the settings.');
    if (room.status !== 'waiting') return fail('Settings can only change between games.');
    room.game = game;
    return succeed(room);
  }

  kick(actor: SessionUser, playerId: string): RoomResult {
    const room = this.managedRoom(actor);
    if (!room) return fail('Only the host can kick players.');
    if (room.status !== 'waiting') return fail('Players can only be kicked between games.');
    if (playerId === actor.id) return fail("You can't kick yourself; leave the room instead.");
    if (!room.players.some((player) => player.id === playerId)) return fail('That player left.');
    this.entries.get(room.id)?.kicked.add(playerId);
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
    this.startedRound(room.id);
    return succeed(room);
  }

  // The players of the series' next round, by seat; null when one of them is gone.
  seriesPlayers(roomId: string): RoomPlayer[] | null {
    const room = this.get(roomId);
    const ids = room?.status === 'playing' ? room.series?.playerIds : undefined;
    if (!room || !ids) return null;
    const players = ids.map((id) => room.players.find((player) => player.id === id));
    return players.every((player) => player !== undefined) ? players : null;
  }

  // The series after its round ended; null when none is on
  roundEnded(roomId: string, end: RoundEnd): SeriesNext | null {
    return this.advance(roomId, (series, firstTo) => afterRound(series, firstTo, end));
  }

  // The series after one of its players left, mid-round (`end`) or between rounds; null when
  // they aren't playing one
  seriesLeft(roomId: string, playerId: string, end: RoundEnd | null): SeriesNext | null {
    if (!this.get(roomId)?.series?.playerIds.includes(playerId)) return null;
    return this.advance(roomId, (series, firstTo) => afterLeaving(series, firstTo, playerId, end));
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
    const room = this.get(roomId);
    if (room) this.stopGame(room);
    return room ?? null;
  }

  private advance(
    roomId: string,
    step: (series: RoomSeries, firstTo: number) => SeriesNext,
  ): SeriesNext | null {
    const room = this.get(roomId);
    if (!room?.series || room.status !== 'playing') return null;
    const next = step(room.series, room.settings.firstTo);
    room.series = next.series;
    if (!next.over) this.startedRound(room.id);
    return next;
  }

  private allRooms(): Room[] {
    return [...this.entries.values()].map((entry) => entry.room);
  }

  private startedRound(roomId: string): void {
    const entry = this.entries.get(roomId);
    if (entry) entry.gameStartedAt = new Date();
  }

  private add(room: Room): Entry {
    const entry: Entry = { room, kicked: new Set(), createdAt: new Date(), gameStartedAt: null };
    this.entries.set(room.id, entry);
    for (const player of room.players) this.roomOf.set(player.id, room.id);
    return entry;
  }

  private stopGame(room: Room): void {
    room.status = 'waiting';
    const entry = this.entries.get(room.id);
    if (entry) entry.gameStartedAt = null;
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
      if (!this.entries.has(id)) return id;
    }
  }
}
