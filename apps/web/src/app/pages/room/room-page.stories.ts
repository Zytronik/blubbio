import { inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { Room, RoomPlayer } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { type MockInstance, expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import { MATCH_SNAPSHOT } from '../../../stories/sample-data';
import { ROOM, ROOMS } from '../../../stories/sample-rooms';
import { GALAXY_PAGE, ON_A_PHONE, inTheGalaxy } from '../../../stories/galaxy';
import { PHONE, deviceWith } from '../../../stories/play-device';
import { serverSends, storyApp } from '../../../stories/story-app';
import { type Spot, onScreen } from '../../core/galaxy/galaxy';
import { RoomFlight, offStage } from '../../core/galaxy/room-flight';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { SocketService } from '../../core/rooms/socket.service';
import { FLIGHT_MS } from '../../../../theme/durations';
import { RoomPage } from './room-page';

const meta: Meta<RoomPage> = {
  title: 'Pages/Room/Page',
  component: RoomPage,
  decorators: inTheGalaxy,
  parameters: GALAXY_PAGE,
  args: { roomId: ROOM.id },
  render: (args) => ({
    props: args,
    template: `<app-room-page [roomId]="roomId" />`,
  }),
};
export default meta;

type Story = StoryObj<RoomPage>;

let asked: MockInstance<SocketService['ask']>;

const [me, , popcorn] = ROOM.players as [RoomPlayer, RoomPlayer, RoomPlayer];
const ANSWERED_AFTER_MS = 300;
const POPCORN_WAS = { x: 400, y: 200, size: 20 };
const PLANET_WAS = { x: 700, y: 300, size: 100 };
const PLACES = { planet: PLANET_WAS, moons: new Map([[popcorn.username, POPCORN_WAS]]) };
const pageShown = signal(true);
let router: Router;

function flightsNamed(name: string, root: HTMLElement): CSSAnimation[] {
  return root
    .getAnimations({ subtree: true })
    .filter((animation) => animation instanceof CSSAnimation)
    .filter(({ animationName }) => animationName === name);
}

function targetOf({ effect }: CSSAnimation): Element | null {
  return effect instanceof KeyframeEffect ? effect.target : null;
}

function flyIn(): void {
  const at = performance.now() - ANSWERED_AFTER_MS;
  inject(RoomFlight).leaveFor(ROOM.id, { at, ...PLACES }, { planet: PLANET_WAS, moons: new Map() });
}

function closeTo({ x, y, size }: Spot): Record<keyof Spot, unknown> {
  return { x: expect.closeTo(x, 0), y: expect.closeTo(y, 0), size: expect.closeTo(size, 0) };
}

const joined = (
  room: Partial<Room> = {},
  more: Parameters<typeof storyApp>[0] = {},
): NonNullable<Story['decorators']> => [
  storyApp({
    ...more,
    socket: { 'room:join': { ok: true, room: { ...ROOM, ...room } }, ...more?.socket },
  }),
];

export const Lobby: Story = { decorators: joined() };
export const ThePageEndsWithTheWindow: Story = {
  decorators: joined(),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('list', { name: 'Seats' });
    const page = canvasElement.querySelector('app-room-lobby')!;
    const storyFrame = page.closest('app-room-page')!.parentElement!;
    storyFrame.style.overflow = 'visible';
    const pageEnd = Math.ceil(page.getBoundingClientRect().bottom + scrollY);
    await expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(pageEnd);
    storyFrame.style.overflow = '';
  },
};
export const PlayersFlyInFromTheRoomsPage: Story = {
  decorators: joined(
    {},
    {
      init: flyIn,
    },
  ),
  play: async ({ canvas, canvasElement }) => {
    const watching = await canvas.findByRole('list', { name: 'Watching' });
    const seats = canvas.getByRole('list', { name: 'Seats' });
    const flightOf = (part: HTMLElement, name: string): CSSAnimation | undefined => {
      const seat = within(part).getByText(name).closest('app-room-seat');
      const moon = seat?.querySelector('app-player-moon');
      return flightsNamed('flyOut', canvasElement).find((flight) =>
        targetOf(flight)?.contains(moon ?? null),
      );
    };
    const flight = await waitFor(() => {
      const found = flightOf(watching, popcorn.username);
      if (!found) throw new Error('popcorn does not fly in.');
      return found;
    });
    flight.pause();
    const flying = flight.effect as KeyframeEffect;
    const delay = Number(flying.getTiming().delay);
    await expect(delay).toBeLessThanOrEqual(-ANSWERED_AFTER_MS);
    flight.currentTime = delay;
    await expect(onScreen(flying.target!)).toEqual(closeTo(offStage(POPCORN_WAS, watching)));
    flight.play();
    await expect(flightOf(seats, me.username)).toBeUndefined();
    const ring = flightsNamed('fadeIn', seats)[0]!;
    await expect(Number(ring.effect!.getTiming().delay)).toBeGreaterThan(500);
  },
};
export const FliesBackAfterAReload: Story = {
  decorators: joined(
    {},
    {
      init: () => {
        router = inject(Router);
        new RoomFlight().leaveFor(ROOM.id, { at: performance.now(), ...PLACES }, PLACES);
      },
    },
  ),
  beforeEach: () => pageShown.set(true),
  render: (args) => ({
    props: { ...args, pageShown },
    template: '@if (pageShown()) { <app-room-page [roomId]="roomId" /> }',
  }),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('list', { name: 'Seats' });
    const [swaying] = flightsNamed('tilt', canvasElement.querySelector('app-room-backdrop')!);
    const swayed = targetOf(swaying!)!;
    swaying!.currentTime = Number(swaying!.effect!.getComputedTiming().duration) / 2;
    await router.navigateByUrl('/multi/rooms');
    pageShown.set(false);
    const flights = await waitFor(() => {
      const found = flightsNamed('flyBack', canvasElement);
      if (found.length === 0) throw new Error('Nothing flies back.');
      return found;
    });
    for (const flight of flights) {
      flight.pause();
      flight.currentTime = Number(flight.effect!.getComputedTiming().endTime) - 0.01;
    }
    const landed = flights.map((flight) => onScreen(targetOf(flight)!));
    const stage = canvasElement.querySelector('app-room-lobby main')!;
    await expect(landed).toContainEqual(closeTo(offStage(POPCORN_WAS, stage)));
    const planet = flights.find((flight) => targetOf(flight)?.querySelector('app-planet'));
    for (const straightening of swayed.getAnimations()) straightening.finish();
    await expect(onScreen(targetOf(planet!)!)).toEqual(closeTo(offStage(PLANET_WAS, stage)));
    await expect(['none', '0deg']).toContain(getComputedStyle(swayed).rotate);
    for (const flight of flights) flight.play();
  },
};
export const FliesBackWhileItStillArrives: Story = {
  decorators: joined(
    {},
    {
      init: () => {
        router = inject(Router);
        inject(RoomFlight).leaveFor(ROOM.id, { at: performance.now(), ...PLACES }, PLACES);
      },
    },
  ),
  beforeEach: () => pageShown.set(true),
  render: (args) => ({
    props: { ...args, pageShown },
    template: '@if (pageShown()) { <app-room-page [roomId]="roomId" /> }',
  }),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('list', { name: 'Seats' });
    const flying = await waitFor(() => {
      const found = flightsNamed('flyOut', canvasElement);
      if (found.length < 2) throw new Error('The planet and the moon do not fly in.');
      return found;
    });
    for (const animation of canvasElement.getAnimations({ subtree: true })) animation.pause();
    for (const flight of flying) {
      flight.currentTime = Number(flight.effect!.getTiming().delay) + FLIGHT_MS / 2;
    }
    const title = canvasElement.querySelector('app-room-title')!;
    for (const arriving of title.getAnimations()) arriving.currentTime = 0;
    await expect(getComputedStyle(title).opacity).toBe('0');
    const parts = flying.map((flight) => targetOf(flight)!);
    const midway = parts.map(onScreen);

    await router.navigateByUrl('/multi/rooms');
    pageShown.set(false);
    const flights = await waitFor(() => {
      const found = flightsNamed('flyBack', canvasElement);
      if (found.length < parts.length) throw new Error('They do not fly back.');
      return found;
    });
    for (const flight of flights) {
      flight.pause();
      flight.currentTime = 0;
    }
    await expect(getComputedStyle(title).opacity).toBe('0');
    await expect(parts.map(onScreen)).toEqual(midway.map(closeTo));
    for (const flight of flights) flight.play();
  },
};
export const FliesInOnlyOnce: Story = {
  decorators: joined({}, { init: flyIn }),
  play: async ({ canvas, canvasElement }) => {
    const planetFrom = (): string =>
      canvasElement
        .querySelector('app-room-backdrop app-planet')!
        .closest<HTMLElement>('[style*="--from"]')!
        .style.getPropertyValue('--from');
    await canvas.findByRole('list', { name: 'Seats' });
    await expect(planetFrom()).not.toBe('0 0');
    serverSends('room:update', { ...ROOM, status: 'playing' });
    await canvas.findByRole('status', { name: 'Joining the game' });
    serverSends('room:update', ROOM);
    await canvas.findByRole('list', { name: 'Seats' });
    await expect(planetFrom()).toBe('0 0');
  },
};
export const KickedWithTheRoomStillOnScreen: Story = {
  decorators: joined({}, { init: () => void (router = inject(Router)) }),
  play: async ({ canvas }) => {
    const leaves = spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const seats = await canvas.findByRole('list', { name: 'Seats' });
    serverSends('room:update', null);
    await waitFor(() => expect(leaves).toHaveBeenCalledWith('/multi/rooms'));
    await expect(seats).toBeInTheDocument();
    await expect(canvas.queryByText('Joining the room…')).toBeNull();
  },
};
export const OnAPhone: Story = {
  decorators: joined(
    { players: ROOM.players.map((player) => ({ ...player, playing: false })) },
    { init: () => void (asked = spyOn(inject(SocketService), 'ask')) },
  ),
  globals: ON_A_PHONE,
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText(/You can watch here\. This screen is too small to play/);
    await expect(canvas.queryByRole('button', { name: 'Take a seat' })).toBeNull();
    await expect(asked).toHaveBeenCalledWith(
      'room:join',
      expect.objectContaining({ watching: true }),
    );
  },
};
export const Joining: Story = {
  decorators: [storyApp()],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status')).toHaveTextContent('Joining the room…');
  },
};
export const JoiningFromTheRoomsPage: Story = {
  args: { roomId: ROOMS[0]!.id },
  decorators: [
    storyApp({
      socket: { 'rooms:watch': ROOMS },
      init: async () => {
        await inject(RoomsStore).watch();
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: ROOMS[0]!.name });
    await expect(canvas.queryByText('Joining the room…')).toBeNull();
  },
};
export const Playing: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': { ok: true, room: { ...ROOM, status: 'playing' } },
        'match:sync': { ok: true, snapshot: MATCH_SNAPSHOT },
        'clock:sync': 0,
      },
    }),
  ],
};
export const SpectatingCountdown: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: {
            ...ROOM,
            status: 'playing',
            players: ROOM.players.map((player) => ({ ...player, playing: player.id !== 'user-1' })),
          },
        },
        'match:sync': {
          ok: true,
          snapshot: {
            start: { ...MATCH_SNAPSHOT.start, playerIds: ['guest-2', 'user-5'], startsAt: 3000 },
            inputs: [],
          },
        },
        'clock:sync': 0,
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const counts = await within(canvasElement).findAllByText(/^[1-4]$/, {}, { timeout: 5000 });
    await expect(counts).toHaveLength(2);
  },
};

export const LeavingAMatchNeverShowsTheLobby: Story = {
  ...SpectatingCountdown,
  play: async ({ canvas, canvasElement }) => {
    const stop = await canvas.findByRole('button', { name: 'Stop watching' });
    await userEvent.click(stop);
    await expect(canvasElement.querySelector('app-room-lobby')).toBeNull();
    await expect(stop).toBeInTheDocument();
  },
};
export const OpponentDropped: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: {
            ...ROOM,
            status: 'playing',
            players: ROOM.players.map((player) =>
              player.id === 'guest-2'
                ? { ...player, connected: false, reconnectBy: 12_000 }
                : player,
            ),
          },
        },
        'match:sync': { ok: true, snapshot: MATCH_SNAPSHOT },
        'clock:sync': 0,
      },
    }),
  ],
};
