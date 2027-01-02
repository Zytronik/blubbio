import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { RANKS, type Room, type RoomPlayer, canManageRoom } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  smallestGap,
} from '../../../../../stories/galaxy';
import { PHONE, TABLET, deviceWith } from '../../../../../stories/play-device';
import { ROOM } from '../../../../../stories/sample-rooms';
import { serverSends, storyApp } from '../../../../../stories/story-app';
import { onScreen } from '../../../../core/galaxy/galaxy';
import { allowedInRoom } from '../../../../core/rooms/allowed-in-room';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { RoomLobby } from './room-lobby';

const meta: Meta<RoomLobby> = {
  title: 'Pages/Room/Features/Room lobby',
  component: RoomLobby,
  decorators: inTheGalaxy,
  parameters: GALAXY_PAGE,
  args: { roomId: ROOM.id },
  render: (args) => ({
    props: { ...args, room: (): Room | null => room(), canManage: (): boolean => canManage() },
    template: `
      <app-room-lobby [roomId]="roomId" [room]="room()" [canManage]="canManage()" />
    `,
  }),
};
export default meta;

type Story = StoryObj<RoomLobby>;

let router: Router;
let room: () => Room | null = () => null;
let canManage = (): boolean => false;

const [me, guest, popcorn] = ROOM.players as [RoomPlayer, RoomPlayer, RoomPlayer];
const NAMES = ['bubblequeen', 'Asuna', 'uyi', 'simitomorrow', 'Mara', 'the_longest_name_there_is'];
const full: Partial<Room> = {
  settings: { ...ROOM.settings, name: 'Thirty letters fit in one room' },
  players: [
    me,
    { ...popcorn, playing: true },
    ...NAMES.map((username, index) => ({
      ...popcorn,
      id: `watcher-${index}`,
      username,
      rank: RANKS[(index * 5) % RANKS.length]!.id,
    })),
  ],
  series: { playerIds: [me.id, popcorn.id], wins: [3, 1], round: 4 },
};

const inRoom = (
  changes: Partial<Room> = {},
  more: Parameters<typeof storyApp>[0] = {},
): NonNullable<Story['decorators']> => [
  storyApp({
    ...more,
    socket: { 'room:join': { ok: true, room: { ...ROOM, ...changes } }, ...more?.socket },
    init: async () => {
      router = inject(Router);
      const rooms = inject(RoomsStore);
      ({ room } = rooms);
      canManage = allowedInRoom(canManageRoom);
      await more?.init?.();
      await rooms.join(ROOM.id);
    },
  }),
];

async function everythingArrived(canvasElement: HTMLElement): Promise<void> {
  const arriving = canvasElement
    .getAnimations({ subtree: true })
    .filter(({ effect }) => effect?.getComputedTiming().iterations === 1);
  await Promise.all(arriving.map(({ finished }) => finished));
}

function moonFlight(canvasElement: HTMLElement, moon: Element): Animation {
  return canvasElement
    .getAnimations({ subtree: true })
    .find(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.target === moon.parentElement?.parentElement &&
        'scale' in effect.getKeyframes()[0]!,
    )!;
}

async function nothingTouches(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  await canvas.findByRole('heading', { name: 'Settings' });
  const parts = [
    canvas.getByRole('list', { name: 'Seats' }),
    canvas.getByRole('list', { name: 'Watching' }),
    canvas.getByRole('button', { name: 'Watch instead' }).parentElement!,
    canvas.getByRole('heading', { name: 'Settings' }).parentElement!,
  ];
  const card = parts[3]!;
  await waitFor(
    () => expect(card.getBoundingClientRect().right).toBeLessThanOrEqual(window.innerWidth),
    { timeout: 4000 },
  );
  parts.push(canvas.getByRole('link', { name: 'Leave' }));
  await waitFor(() => expect(smallestGap(parts)).toBeGreaterThan(0), { timeout: 4000 });
}

const RING = 1.08;
function ringGap(canvasElement: HTMLElement): number {
  const canvas = within(canvasElement);
  const seat = canvas.getByRole('list', { name: 'Seats' }).firstElementChild!;
  const { left, width } = seat.getBoundingClientRect();
  const ring = left + (width * (1 + RING)) / 2;
  const words = ['V', /^first to/].map((text) => canvas.getByText(text));
  return Math.min(...words.map((word) => word.getBoundingClientRect().left)) - ring;
}

function middleOf(letter: HTMLElement): number {
  const { left, width } = letter.getBoundingClientRect();
  return left + width / 2;
}

export const Host: Story = { decorators: inRoom() };
export const TheVersusClashes: Story = {
  decorators: inRoom(),
  play: async ({ canvas }) => {
    const letters = [await canvas.findByText('V'), canvas.getByText('S')];
    const apart = (): number => middleOf(letters[1]!) - middleOf(letters[0]!);
    const flights = letters.map((letter) => letter.getAnimations()[0]!);
    for (const flight of flights) {
      flight.pause();
      flight.currentTime = Number(flight.effect!.getTiming().delay);
    }
    const start = apart();
    for (const flight of flights) flight.finish();
    await expect(start).toBeGreaterThan(apart() * 2);
  },
};
export const ThePlanetSwaysAtOnce: Story = {
  decorators: inRoom(),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('list', { name: 'Seats' });
    const swaying = canvasElement.querySelector('app-room-lobby app-planet')!.parentElement!;
    const delays = swaying.getAnimations().map(({ effect }) => effect!.getTiming().delay);
    await expect(delays).toEqual([0]);
  },
};
export const AloneInTheRoom: Story = {
  decorators: inRoom({ players: [{ ...me, ready: false }] }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('open seat')).toBeInTheDocument();
  },
};
function leftOf(element: Element): number {
  return element.getBoundingClientRect().left;
}

async function sharesTheEdgesOfTheSeats(canvasElement: HTMLElement): Promise<void> {
  const canvas = within(canvasElement);
  const seats = (await canvas.findByRole('list', { name: 'Seats' })).children;
  const watchers = canvas.getByRole('list', { name: 'Watching' }).children;
  await expect(leftOf(watchers[0]!)).toBeCloseTo(leftOf(seats[0]!), 0);
  await expect(leftOf(watchers[1]!)).toBeCloseTo(leftOf(seats[1]!), 0);
}

export const FullRoom: Story = {
  decorators: inRoom(full),
  play: async ({ canvasElement }) => {
    await nothingTouches(canvasElement);
    await sharesTheEdgesOfTheSeats(canvasElement);
  },
};
export const TheOrbitsGoThroughTheSeats: Story = {
  decorators: inRoom(full),
  play: async ({ canvas, canvasElement }) => {
    const seats = await canvas.findByRole('list', { name: 'Seats' });
    await everythingArrived(canvasElement);
    const moons = [...seats.querySelectorAll('app-player-moon')].map(onScreen);
    const orbits = [...canvasElement.querySelectorAll('app-room-backdrop > div')].map(onScreen);
    for (const [seat, moon] of moons.entries()) {
      const { x, y, size } = orbits[seat]!;
      const offTheLine = Math.abs(Math.hypot(moon.x - x, moon.y - y) - size / 2);
      await expect(offTheLine).toBeLessThan(moon.size / 20);
    }
  },
};
export const TheMoonFliesToTheWatchers: Story = {
  decorators: inRoom(
    { players: [me, { ...guest, connected: true }, popcorn] },
    {
      socket: {
        'room:play': {
          ok: true,
          room: {
            ...ROOM,
            players: [{ ...me, playing: false }, { ...guest, connected: true }, popcorn],
          },
        },
      },
    },
  ),
  play: async ({ canvas, canvasElement }) => {
    const seats = await canvas.findByRole('list', { name: 'Seats' });
    const [mine, theirs] = [...seats.querySelectorAll('app-player-moon')] as [Element, Element];
    await everythingArrived(canvasElement);
    const [seat, opponent] = [onScreen(mine), onScreen(theirs)];
    await userEvent.click(canvas.getByRole('button', { name: 'Watch instead' }));
    await canvas.findByRole('button', { name: 'Take a seat' });
    const watchers = canvas.getByRole('list', { name: 'Watching' });
    const [moon] = watchers.querySelectorAll('app-player-moon');
    const flight = moonFlight(canvasElement, moon!);
    flight.currentTime = 0;
    await expect(Math.abs(onScreen(moon!).x - seat.x)).toBeLessThan(2);
    await expect(Math.abs(onScreen(moon!).size - seat.size)).toBeLessThan(2);
    flight.finish();
    await expect(onScreen(moon!).size).toBeLessThan(seat.size / 4);
    await expect(Math.abs(onScreen(theirs).x - opponent.x)).toBeLessThan(2);
  },
};
export const TakingASeat: Story = {
  decorators: inRoom(
    { hostId: guest.id, players: [guest, { ...me, playing: false }] },
    {
      socket: {
        'room:play': {
          ok: true,
          room: { ...ROOM, hostId: guest.id, players: [guest, { ...me, ready: false }] },
        },
      },
    },
  ),
  play: async ({ canvas, canvasElement }) => {
    const take = await canvas.findByRole('button', { name: 'Take a seat' });
    await everythingArrived(canvasElement);
    await userEvent.click(take);
    await canvas.findByRole('button', { name: 'Watch instead' });
    const seats = canvas.getByRole('list', { name: 'Seats' });
    await expect(within(seats).getByText('open seat')).toBeInTheDocument();
  },
};
export const AfterAMatch: Story = {
  decorators: inRoom({ series: { playerIds: ['user-1', 'guest-2'], wins: [3, 1], round: 4 } }),
};
export const Player: Story = {
  decorators: inRoom({ hostId: 'user-2' }),
  play: async ({ canvas }) => {
    await canvas.findByText(/Only the host can change/);
    await expect(canvas.queryByRole('button', { name: /Options for/ })).toBeNull();
    await expect(canvas.queryByRole('button', { name: 'Start game' })).toBeNull();
  },
};
export const Admin: Story = {
  decorators: inRoom({ hostId: 'user-2' }, { session: 'admin' }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Game settings' })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: 'Start game' })).toBeInTheDocument();
  },
};
export const PrivateRoom: Story = {
  decorators: inRoom({ settings: { ...ROOM.settings, isPrivate: true } }),
};
export const SprintRace: Story = {
  decorators: inRoom({ game: { ...ROOM.game, mode: 'sprint' } }),
};
export const HighscoreRace: Story = {
  decorators: inRoom({ game: { ...ROOM.game, mode: 'highscore' } }),
};
export const SurvivalRace: Story = {
  decorators: inRoom({ game: { ...ROOM.game, mode: 'survival' } }),
};
export const OptionsOfAPlayer: Story = {
  decorators: inRoom(),
  play: async ({ canvas }) => {
    const options = await canvas.findByRole('button', { name: 'Options for popcorn' });
    const watching = canvas.getByRole('heading', { name: 'Watching' });
    const placeBefore = watching.offsetTop;
    await waitFor(() => userEvent.click(options));
    const dialog = await canvas.findByRole('dialog', { name: 'popcorn' });
    await expect(watching.offsetTop).toBe(placeBefore);
    const backdrop = dialog.closest('app-dialog')!;
    await waitFor(() => expect(getComputedStyle(backdrop).opacity).toBe('1'));
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      const opacity = Number(getComputedStyle(backdrop).opacity);
      return expect(backdrop.isConnected && opacity > 0 && opacity < 0.9).toBe(true);
    });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
  },
};
export const OptionsStayClosedWhenThePlayerReturns: Story = {
  decorators: inRoom(),
  play: async ({ canvas }) => {
    const options = await canvas.findByRole('button', { name: 'Options for popcorn' });
    await waitFor(() => userEvent.click(options));
    const dialog = await canvas.findByRole('dialog', { name: 'popcorn' });
    serverSends('room:update', { ...ROOM, players: [me, guest] });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    serverSends('room:update', ROOM);
    await canvas.findByRole('button', { name: 'Options for popcorn' });
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};
export const GameSettingsStayClosedForANewHost: Story = {
  decorators: inRoom(),
  play: async ({ canvas }) => {
    const settings = await canvas.findByRole('button', { name: 'Game settings' });
    await waitFor(() => userEvent.click(settings));
    const dialog = await canvas.findByRole('dialog', { name: 'Versus settings' });
    serverSends('room:update', { ...ROOM, hostId: guest.id });
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    serverSends('room:update', ROOM);
    await canvas.findByRole('button', { name: 'Game settings' });
    await expect(canvas.queryByRole('dialog')).toBeNull();
  },
};
export const EditingTheGame: Story = {
  decorators: inRoom(),
  play: async ({ canvas }) => {
    const settings = await canvas.findByRole('button', { name: 'Game settings' });
    const watching = canvas.getByRole('heading', { name: 'Watching' });
    const placeBefore = watching.offsetTop;
    await waitFor(() => userEvent.click(settings));
    await canvas.findByRole('dialog', { name: 'Versus settings' });
    await expect(watching.offsetTop).toBe(placeBefore);
  },
};
export const EscapeInTheNameStays: Story = {
  decorators: inRoom(),
  play: async ({ canvas }) => {
    const leaves = spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const name = await canvas.findByRole('textbox', { name: 'Room name' });
    await userEvent.type(name, ' 2{Escape}');
    await expect(name).toHaveValue(ROOM.settings.name);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(leaves).toHaveBeenCalledWith('/multi/rooms'));
    await expect(leaves).toHaveBeenCalledOnce();
  },
};
export const FullRoomOnAPhone: Story = {
  ...FullRoom,
  play: async ({ canvas, canvasElement }) => {
    await nothingTouches(canvasElement);
    const options = canvas.getByRole('button', { name: 'Options for the_longest_name_there_is' });
    const place = canvas.getAllByText(/#14 global/).at(-1)!;
    await waitFor(() => expect(smallestGap([place, options])).toBeGreaterThan(0));
    const links = [/^Leave/, /^Notifications/].map((name) => canvas.getByRole('link', { name }));
    await expect(smallestGap(links)).toBeGreaterThan(0);
    const badge = canvas.getByRole('link', { name: 'Your profile' }).parentElement!;
    const facts = canvas.getByText(/^host /).parentElement!;
    await waitFor(() => expect(smallestGap([badge, facts])).toBeGreaterThan(4));
    await waitFor(() => expect(ringGap(canvasElement)).toBeGreaterThan(0));
  },
  globals: ON_A_PHONE,
  beforeEach: () => deviceWith(PHONE),
};
export const FullRoomOnATablet: Story = {
  ...FullRoom,
  play: ({ canvasElement }) => nothingTouches(canvasElement),
  globals: ON_A_TABLET,
  beforeEach: () => deviceWith(TABLET),
};
export const FullRoomOnATabletSideways: Story = {
  ...FullRoom,
  globals: ON_A_TABLET_SIDEWAYS,
  beforeEach: () => deviceWith(TABLET),
};
export const FullRoomInALowWindow: Story = { ...FullRoom, globals: IN_A_LOW_WINDOW };
