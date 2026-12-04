import { DEFAULT_HANDLING } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { type Room, canStartGame, defaultRoomSettings, roomSettingsError } from './rooms';

const a = { id: 'a', role: 'user' } as const;
const b = { id: 'b', role: 'user' } as const;

const player = (id: string): Room['players'][number] => ({
  id,
  username: id,
  isGuest: false,
  connected: true,
  handling: DEFAULT_HANDLING,
});

describe('rooms', () => {
  it('accepts the default settings and keeps long names within the limit', () => {
    expect(roomSettingsError(defaultRoomSettings('Zytronik'))).toBeNull();
    expect(roomSettingsError(defaultRoomSettings('x'.repeat(40)))).toBeNull();
  });

  it('rejects empty names, sizes out of range and missing fields', () => {
    const settings = defaultRoomSettings('Zytronik');
    expect(roomSettingsError({ ...settings, name: '   ' })).not.toBeNull();
    expect(roomSettingsError({ ...settings, maxPlayers: 1 })).not.toBeNull();
    expect(roomSettingsError({ ...settings, maxPlayers: 2.5 })).not.toBeNull();
    expect(roomSettingsError({ name: 'Room', maxPlayers: 4 })).not.toBeNull();
  });

  it('lets only the host start, with two players, while waiting', () => {
    const room: Room = {
      id: 'abc123',
      settings: defaultRoomSettings('a'),
      hostId: 'a',
      players: [player('a')],
      status: 'waiting',
    };
    expect(canStartGame(room, a)).toBe(false);
    const full = { ...room, players: [player('a'), player('b')] };
    expect(canStartGame(full, a)).toBe(true);
    expect(canStartGame(full, b)).toBe(false);
    expect(canStartGame({ ...full, status: 'playing' }, a)).toBe(false);
  });

  it('lets admins in the room run it like the host', () => {
    const room: Room = {
      id: 'abc123',
      settings: defaultRoomSettings('a'),
      hostId: 'a',
      players: [player('a'), player('b')],
      status: 'waiting',
    };
    expect(canStartGame(room, { ...b, role: 'admin' })).toBe(true);
    expect(canStartGame(room, { id: 'c', role: 'admin' })).toBe(false);
  });
});
