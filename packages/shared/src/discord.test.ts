import { DEFAULT_HANDLING, VERSUS_SETTINGS } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { discordActivity } from './discord';
import { NO_PLACES, type Room, type RoomPlayer } from './rooms';

const SITE = 'https://blubb.io';

const player = (id: string): RoomPlayer => ({
  id,
  username: id,
  isGuest: false,
  rank: null,
  country: null,
  places: NO_PLACES,
  connected: true,
  reconnectBy: null,
  handling: DEFAULT_HANDLING,
  playing: true,
  ready: false,
});

const ROOM: Room = {
  id: 'K4T9QZ',
  settings: { name: 'A', maxPlayers: 3, isPrivate: false, firstTo: 3 },
  game: { mode: 'standard', settings: VERSUS_SETTINGS },
  hostId: 'a',
  players: [player('a'), player('b')],
  status: 'waiting',
  ranked: false,
  season: null,
  series: null,
};

describe('discordActivity', () => {
  it('shows a public room with its players and a link to join', () => {
    expect(discordActivity(ROOM, null, SITE)).toEqual({
      details: 'Room: A',
      state: 'In the lobby',
      party: { id: 'K4T9QZ', size: [2, 3] },
      buttons: [{ label: 'Join room', url: 'https://blubb.io/rooms/K4T9QZ' }],
    });
  });

  it('offers no link to a full room', () => {
    const full = { ...ROOM, players: [...ROOM.players, player('c')] };
    expect(discordActivity(full, null, SITE).buttons).toBeUndefined();
  });

  it('never names or links a private or ranked room', () => {
    const secret = { ...ROOM, settings: { ...ROOM.settings, name: 'Secret', isPrivate: true } };
    const ranked = { ...secret, ranked: true };
    expect(discordActivity({ ...secret, status: 'playing' }, null, SITE)).toEqual({
      details: 'In a private room',
      state: 'In a match',
    });
    expect(discordActivity(ranked, null, SITE)).toEqual({ details: 'Playing ranked' });
  });

  it('shows a solo game with the time since it started, else the menus', () => {
    expect(discordActivity(null, { modeName: 'Sprint', startedAt: 5 }, SITE)).toEqual({
      details: 'Playing Sprint',
      timestamps: { start: 5 },
    });
    expect(discordActivity(null, null, SITE)).toEqual({ details: 'In the menus' });
  });
});
