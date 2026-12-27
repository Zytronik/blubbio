import { inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LOBBY_MODES, RANKS, type RoomSummary } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  linesOf,
  pointAt,
  smallestGap,
} from '../../../stories/galaxy';
import { failsOnce, startOver } from '../../../stories/fails-once';
import { PHONE, TABLET, deviceWith } from '../../../stories/play-device';
import { ROOM, ROOMS } from '../../../stories/sample-rooms';
import { ApiError, PENDING, serverSends, storyApp } from '../../../stories/story-app';
import { Galaxy } from '../../core/galaxy/galaxy';
import { CORNER } from '../../core/galaxy/galaxy-page';
import { RoomFlight } from '../../core/galaxy/room-flight';
import { ToastStore } from '../../core/toasts/toast.store';
import { RoomListingPage } from './room-listing-page';

const NAMES = ['Friday night', 'gg', '1v1 me', 'Werkschau', 'last one standing', 'no garbage pls'];

function manyRooms(count: number): RoomSummary[] {
  return Array.from({ length: count }, (_, index) => {
    const players = 1 + ((index * 3) % 7);
    return {
      id: `ROOM${index}`,
      name: NAMES[index % NAMES.length]!,
      mode: LOBBY_MODES[index % LOBBY_MODES.length]!,
      players: Array.from({ length: players }, (_player, at) => ({
        username: `Player ${index}-${at}`,
        rank: (index + at) % 5 === 0 ? null : RANKS[(index * 5 + at * 3) % RANKS.length]!.id,
        playing: at < 2,
        host: at === 0,
      })),
      maxPlayers: 8,
      status: index % 4 === 1 ? 'playing' : 'waiting',
    };
  });
}

const listed = (rooms: readonly RoomSummary[]): ReturnType<typeof storyApp> =>
  storyApp({ socket: { 'rooms:watch': rooms } });

let router: Router | null = null;
let galaxy: Galaxy | null = null;
let roomFlight: RoomFlight;
let toasts: InstanceType<typeof ToastStore> | null = null;

const listedWithRouter = (rooms: readonly RoomSummary[]): ReturnType<typeof storyApp> =>
  storyApp({
    socket: { 'rooms:watch': rooms },
    init: (): void => {
      router = inject(Router);
      galaxy = inject(Galaxy);
      roomFlight = inject(RoomFlight);
    },
  });

function planetsOf(root: HTMLElement): { x: number; y: number; radius: number }[] {
  return [...root.querySelectorAll('ul[aria-label="Open rooms"] > li')].map((room) => {
    const { left, top, width } = room.getBoundingClientRect();
    return { x: left + width / 2, y: top + width / 2, radius: width / 2 };
  });
}

function closest(planets: ReturnType<typeof planetsOf>): number {
  return Math.min(
    ...planets.flatMap((a, index) =>
      planets.slice(index + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y) - a.radius - b.radius),
    ),
  );
}

async function turnThePage(canvas: ReturnType<typeof within>): Promise<void> {
  const more = await canvas.findByRole('button', { name: 'More rooms' });
  await waitFor(() => userEvent.click(more));
}

const meta: Meta<RoomListingPage> = {
  title: 'Pages/Room listing/Page',
  component: RoomListingPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<RoomListingPage>;

export const Rooms: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    await canvas.findByText('4 rooms · 2 to join');
    const rooms = within(canvas.getByRole('list', { name: 'Open rooms' })).getAllByRole('link');
    await expect(rooms[0]).toHaveAttribute('href', expect.stringMatching(/\/rooms\/K4T9QZ$/));
    await expect(canvas.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/multi$/),
    );
  },
};
const isUnfolding = (animation: Animation): boolean =>
  animation instanceof CSSAnimation && animation.animationName === 'fadeIn';

export const FlyingOutOfTheirMode: Story = {
  decorators: [listed(manyRooms(20))],
  play: async ({ canvas, canvasElement }) => {
    const links = await canvas.findAllByRole('link', { name: /Player \d+-0/ });
    const flights = links.map((link) => {
      const flight = link.getAnimations()[0]!;
      flight.pause();
      flight.currentTime = 0;
      return flight;
    });
    const starts = links.map((link) => {
      const { left, top, width, height } = link.getBoundingClientRect();
      return { x: left + width / 2, y: top + height / 2 };
    });
    for (const [index, start] of starts.entries()) {
      const mode = index % LOBBY_MODES.length;
      for (const [other, { x, y }] of starts.entries()) {
        const apart = Math.hypot(x - start.x, y - start.y);
        if (other % LOBBY_MODES.length === mode) await expect(apart).toBeLessThan(2);
        else await expect(apart).toBeGreaterThan(20);
      }
    }
    for (const link of links) {
      const [unfolding] = link.getAnimations({ subtree: true }).filter(isUnfolding);
      await expect(Number(unfolding!.effect!.getComputedTiming().delay)).toBeGreaterThanOrEqual(
        750,
      );
    }
    const moved = (flights[0]!.effect as KeyframeEffect).getKeyframes().flatMap(Object.keys);
    await expect(moved).not.toContain('pointerEvents');
    for (const flight of flights) flight.finish();
    await expect(closest(planetsOf(canvasElement))).toBeGreaterThan(-1);
  },
};
const pageShown = signal(true);
async function everyRoomArrived(canvas: ReturnType<typeof within>): Promise<void> {
  const list: HTMLElement = canvas.getByRole('list', { name: 'Open rooms' });
  const arriving = list
    .getAnimations({ subtree: true })
    .filter((animation) => animation.effect!.getComputedTiming().endTime !== Infinity);
  await Promise.all(arriving.map(({ finished }) => finished));
}

interface Leaving {
  path: string;
  arrived: boolean;
  flies: boolean;
}

const leavingFor = ({ path, arrived, flies }: Leaving): Story => ({
  decorators: [listedWithRouter(manyRooms(20))],
  render: (): { template: string; props: object } => ({
    template: '@if (pageShown()) { <app-room-listing-page /> }',
    props: { pageShown },
  }),
  play: async ({ canvas }): Promise<void> => {
    pageShown.set(true);
    const room = await canvas.findByRole('link', { name: /Player 0-0/ });
    if (arrived) await everyRoomArrived(canvas);
    await router!.navigateByUrl(path);
    pageShown.set(false);
    await waitFor(() => expect(router!.url).toBe(path));
    await waitFor(() =>
      expect(getComputedStyle(room.closest('[data-galaxy]')!).animationName).toMatch(/^fadeOut/),
    );
    await expect(getComputedStyle(room).animationName === 'flyBack').toBe(flies);
    await expect(room.closest('[inert]')).not.toBeNull();
    await expect(galaxy!.pickedPlace()).toBe('rooms');
    await waitFor(() => expect(room).not.toBeInTheDocument(), { timeout: 3000 });
  },
});
export const FlyingBackToTheMenu: Story = leavingFor({
  path: '/multi',
  arrived: true,
  flies: true,
});
export const FadingOutWhileTheyArrive: Story = leavingFor({
  path: '/multi',
  arrived: false,
  flies: false,
});
export const FadingOutToAnotherPage: Story = leavingFor({
  path: '/wiki',
  arrived: true,
  flies: false,
});
export const ANewRoomStaysOutOfTheWay: Story = {
  decorators: [listed(manyRooms(3))],
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: /Player 2-0/ });
    serverSends('rooms:list', manyRooms(4));
    const opened = await canvas.findByRole('link', { name: /Player 3-0/ });
    await expect(getComputedStyle(opened).animationName).toMatch(/^sweepIn/);
  },
};
export const TheFirstRoomOfAnEmptyList: Story = {
  decorators: [listed([])],
  play: async ({ canvas }) => {
    await canvas.findByText('No open rooms');
    serverSends('rooms:list', manyRooms(1));
    const opened = await canvas.findByRole('link', { name: /Player 0-0/ });
    await expect(getComputedStyle(opened).animationName).toMatch(/^sweepIn/);
  },
};
export const PointedAt: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    await pointAt(within(list).getAllByRole('link')[3]!);
    const [details] = await canvas.findAllByText('Highscore · 3 of 6 players');
    await expect(details).toBeVisible();
  },
};
export const PointedAtMakesRoom: Story = {
  decorators: [listed(manyRooms(20))],
  play: async ({ canvas, canvasElement }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    await waitFor(() => expect(planetsOf(canvasElement)).toHaveLength(20));
    const before = planetsOf(canvasElement);
    await pointAt(within(list).getAllByRole('link')[0]!);
    await waitFor(() =>
      expect(planetsOf(canvasElement)[0]!.radius).toBeGreaterThan(before[0]!.radius * 1.2),
    );
    await waitFor(() => expect(closest(planetsOf(canvasElement))).toBeGreaterThan(-8));
  },
};
export const PickedWithTheArrows: Story = {
  decorators: [listed(manyRooms(20))],
  play: async ({ canvas, canvasElement }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    const rooms = within(list).getAllByRole('link');
    const resting = planetsOf(canvasElement);
    const focused = (): (typeof resting)[number] =>
      resting[rooms.findIndex((room) => room === document.activeElement)]!;
    await userEvent.keyboard('{ArrowRight}');
    await expect(rooms[0]).toHaveFocus();
    await canvas.findByText('enter join');
    for (const [key, axis, way] of [
      ['{ArrowRight}', 'x', 1],
      ['{ArrowUp}', 'y', -1],
      ['{ArrowLeft}', 'x', -1],
      ['{ArrowDown}', 'y', 1],
    ] as const) {
      const before = focused();
      await userEvent.keyboard(key);
      const after = focused();
      await expect((after[axis] - before[axis]) * way).toBeGreaterThan(0);
      await expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeLessThan(
        before.radius * 4,
      );
    }
    await userEvent.keyboard('{ArrowRight>12/}');
    const edge = focused();
    await userEvent.keyboard('{ArrowRight}');
    await expect(focused()).toEqual(edge);
  },
};
export const PointingTakesTheFocusAlong: Story = {
  decorators: [listedWithRouter(ROOMS)],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    const [first, , , last] = within(list).getAllByRole('link');
    await userEvent.keyboard('{ArrowRight}');
    await expect(first).toHaveFocus();
    await pointAt(last!);
    await waitFor(() => expect(last).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(router?.url).toBe('/rooms/H3J6NB'));
  },
};
export const EnterJoinsTheRoomPointedAt: Story = {
  decorators: [listedWithRouter(ROOMS)],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    await pointAt(within(list).getAllByRole('link')[3]!);
    await canvas.findByText('enter join');
    await expect(document.body).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(router?.url).toBe('/rooms/H3J6NB'));
  },
};
export const TabWalksThroughTheRooms: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    const rooms = within(list).getAllByRole('link');
    rooms[0]!.focus();
    await userEvent.tab();
    await expect(rooms[1]).toHaveFocus();
    await userEvent.tab({ shift: true });
    await expect(rooms[0]).toHaveFocus();
  },
};
export const NamedForScreenReaders: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    const room = await canvas.findByRole('link', { name: /highscore party.*3 of 6 players/ });
    await expect(room).toHaveAttribute('href', expect.stringMatching(/\/rooms\/H3J6NB$/));
  },
};
export const ArrowsInAList: Story = {
  globals: ON_A_TABLET,
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    const rooms = within(list).getAllByRole('link');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}');
    await expect(rooms[1]).toHaveFocus();
  },
};
export const ClosedRoomsStayShut: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    const [, full, playing] = within(list).getAllByRole('link');
    for (const room of [full!, playing!]) {
      await expect(room).toHaveAttribute('aria-disabled', 'true');
      await expect(room).not.toHaveAttribute('href');
    }
  },
};
export const OneRoom: Story = {
  decorators: [listed(ROOMS.slice(0, 1))],
  play: async ({ canvas }) => {
    await canvas.findByText('1 room · 1 to join');
  },
};
export const TwentyRooms: Story = {
  decorators: [listed(manyRooms(20))],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText('20 rooms · 15 to join');
    await waitFor(() => expect(planetsOf(canvasElement)).toHaveLength(20));
    await expect(closest(planetsOf(canvasElement))).toBeGreaterThan(-1);
    await expect(canvas.queryByRole('navigation', { name: 'Pages of rooms' })).toBeNull();
  },
};
export const MoreRoomsThanFit: Story = {
  decorators: [listed(manyRooms(45))],
  play: async ({ canvas }) => {
    await canvas.findByRole('img', { name: 'Page 1 of 3' });
    await expect(canvas.queryByRole('button', { name: 'Previous rooms' })).toBeNull();
    await turnThePage(canvas);
    await canvas.findByRole('img', { name: 'Page 2 of 3' });
    const previous = canvas.getByRole('button', { name: 'Previous rooms' });
    await waitFor(() => expect(previous).toBeVisible());
  },
};
export const TheLastPage: Story = {
  decorators: [listed(manyRooms(45))],
  play: async ({ canvas, canvasElement }) => {
    await turnThePage(canvas);
    await canvas.findByRole('img', { name: 'Page 2 of 3' });
    await turnThePage(canvas);
    await canvas.findByRole('img', { name: 'Page 3 of 3' });
    await expect(canvas.queryByRole('button', { name: 'More rooms' })).toBeNull();
    await waitFor(() => expect(planetsOf(canvasElement)).toHaveLength(5));
  },
};
export const TurnedWithTheArrows: Story = {
  decorators: [listed(manyRooms(45))],
  play: async ({ canvas }) => {
    await canvas.findByRole('img', { name: 'Page 1 of 3' });
    for (let press = 0; press < 8 && !canvas.queryByLabelText('Page 2 of 3'); press += 1) {
      await userEvent.keyboard('{ArrowRight}');
    }
    await canvas.findByRole('img', { name: 'Page 2 of 3' });
    await userEvent.keyboard('{ArrowRight}');
    const list = canvas.getByRole('list', { name: 'Open rooms' });
    await waitFor(() => expect(within(list).getAllByRole('link')[0]).toHaveFocus());
  },
};
export const TurningThePageLetsGoOfTheRoom: Story = {
  decorators: [listed(manyRooms(45))],
  play: async ({ canvas }) => {
    await canvas.findByRole('img', { name: 'Page 1 of 3' });
    for (let press = 0; press < 8 && !canvas.queryByLabelText('Page 2 of 3'); press += 1) {
      await userEvent.keyboard('{ArrowRight}');
    }
    await canvas.findByRole('img', { name: 'Page 2 of 3' });
    await expect(document.body).toHaveFocus();
    const code = canvas.getByLabelText('Room code');
    await userEvent.type(code, 'AB');
    const list = canvas.getByRole('list', { name: 'Open rooms' });
    await pointAt(within(list).getAllByRole('link').at(-1)!);
    await userEvent.keyboard('CDEF');
    await expect(code).toHaveValue('ABCDEF');
  },
};
export const MoreRoomsInAList: Story = {
  globals: ON_A_TABLET,
  decorators: [listed(manyRooms(45))],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('img', { name: 'Page 1 of 6' });
    await expect(planetsOf(canvasElement)).toHaveLength(8);
    await turnThePage(canvas);
    await canvas.findByRole('img', { name: 'Page 2 of 6' });
    await waitFor(() => expect(planetsOf(canvasElement)).toHaveLength(8));
    const list = canvas.getByRole('list', { name: 'Open rooms' });
    await waitFor(() => expect(Math.abs(list.getBoundingClientRect().top)).toBeLessThan(2));
  },
};
export const ListedAgainWhileTheyArrive: Story = {
  decorators: [listed(manyRooms(45))],
  play: async ({ canvas }) => {
    await turnThePage(canvas);
    await canvas.findByRole('img', { name: 'Page 2 of 3' });
    const arriving = canvas.getByRole('link', { name: /Player 26-0/ });
    const arrives = getComputedStyle(arriving).animationDelay;
    serverSends('rooms:list', manyRooms(45));
    await new Promise(requestAnimationFrame);
    await expect(getComputedStyle(arriving).animationDelay).toBe(arrives);
  },
};
export const ARoomCloses: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText('4 rooms · 2 to join');
    serverSends('rooms:list', ROOMS.slice(1));
    await canvas.findByText('3 rooms · 1 to join');
    await waitFor(() => expect(planetsOf(canvasElement)).toHaveLength(3));
  },
};
export const ThePickedRoomCloses: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    await canvas.findByText('4 rooms · 2 to join');
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('link', { name: /simitomorrow's room/ })).toHaveFocus();
    serverSends('rooms:list', ROOMS.slice(1));
    await canvas.findByText('3 rooms · 1 to join');
    await expect(document.body).toHaveFocus();
  },
};
export const NoRooms: Story = {
  decorators: [listed([])],
  play: async ({ canvas }) => {
    await canvas.findByText('Open one, or join a private one by its code.');
  },
};
export const Loading: Story = {
  decorators: [storyApp()],
  play: async ({ canvas }) => {
    await canvas.findByText('Looking for rooms…');
  },
};
export const NotLoaded: Story = {
  decorators: [
    storyApp({
      socket: { 'rooms:watch': new ApiError(503, 'Back soon.') },
      init: (): void => {
        toasts = inject(ToastStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
    await expect(toasts?.toasts()).toEqual([]);
  },
};
export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ socket: { 'rooms:watch': failsOnce(ROOMS) } })],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText('4 rooms · 2 to join');
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ socket: { 'rooms:watch': failsOnce(PENDING) } })],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    const retry = canvas.getByRole('button', { name: 'try again' });
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
  },
};
export const Opening: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    const open = await canvas.findByRole('button', { name: 'open a room' });
    await waitFor(() => userEvent.click(open));
    await expect(open).toBeDisabled();
    await expect(open).toHaveAttribute('aria-busy', 'true');
  },
};
export const OpeningFliesOutOfTheButton: Story = {
  decorators: [
    storyApp({
      socket: { 'rooms:watch': ROOMS, 'room:create': { ok: true, room: ROOM } },
      init: () => void (roomFlight = inject(RoomFlight)),
    }),
  ],
  render: (): { template: string; props: object } => ({
    template: '@if (pageShown()) { <app-room-listing-page /> }',
    props: { pageShown },
  }),
  play: async ({ canvas }): Promise<void> => {
    pageShown.set(true);
    const open = await canvas.findByRole('button', { name: 'open a room' });
    await waitFor(() => userEvent.click(open));
    await waitFor(() => expect(open).toBeEnabled());
    pageShown.set(false);
    await waitFor(() => expect(roomFlight.arrival?.planet).toEqual(CORNER));
    const afterAReload = new RoomFlight();
    afterAReload.enter(ROOM.id);
    await expect(afterAReload.home?.planet).toEqual(CORNER);
    roomFlight.leave();
  },
};
export const ARoomNotDrawnYet: Story = {
  decorators: [listedWithRouter(manyRooms(3))],
  render: (): { template: string; props: object } => ({
    template: '@if (pageShown()) { <app-room-listing-page /> }',
    props: { pageShown },
  }),
  play: async ({ canvas }): Promise<void> => {
    pageShown.set(true);
    const room = await canvas.findByRole('link', { name: /Player 2-0/ });
    await router!.navigateByUrl('/rooms/ROOM3');
    serverSends('rooms:list', manyRooms(4));
    pageShown.set(false);
    await waitFor(() => expect(room).not.toBeInTheDocument(), { timeout: 3000 });
    await expect(roomFlight.arrival).toBeNull();
  },
};
export const NotOpened: Story = {
  decorators: [
    storyApp({
      socket: { 'rooms:watch': ROOMS, 'room:create': new ApiError(503, 'Back soon.') },
    }),
  ],
  play: async ({ canvas }) => {
    const open = await canvas.findByRole('button', { name: 'open a room' });
    await waitFor(() => userEvent.click(open));
    await canvas.findByText("The room couldn't be made");
    await expect(open).toBeEnabled();
  },
};
export const CodeWrong: Story = {
  decorators: [listed(ROOMS)],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Room code'), 'abc{Enter}');
    await expect(await canvas.findByText('Needs 6 characters.')).toBeInTheDocument();
  },
};
export const CodeWrongInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: [listed(ROOMS)],
  play: async (context) => {
    await CodeWrong.play!(context);
    await expect(linesOf(context.canvas.getByText('Needs 6 characters.'))).toBe(1);
  },
};
export const JoiningByCode: Story = {
  decorators: [listedWithRouter(ROOMS)],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Room code'), 'k47hq2{Enter}');
    await waitFor(() => expect(router?.url).toBe('/rooms/K47HQ2'));
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [listed(ROOMS)],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText(/too small to play/);
    await expect(canvas.queryByRole('button', { name: 'open a room' })).toBeNull();
    await waitFor(() => expect(canvas.getAllByText('host')[0]).toBeVisible());
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(innerWidth);
  },
};
export const NoRoomsOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [listed([])],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText('You can join a private one by its code.');
  },
};
export const OnATablet: Story = { globals: ON_A_TABLET, decorators: [listed(manyRooms(8))] };
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [listed(manyRooms(20))],
  beforeEach: () => deviceWith(TABLET),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(/need a keyboard to play/);
    await waitFor(() => expect(planetsOf(canvasElement)).toHaveLength(8));
  },
};
export const FirstTapPicks: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [listedWithRouter(ROOMS)],
  beforeEach: () => deviceWith(TABLET),
  play: async ({ canvas }) => {
    const list = await canvas.findByRole('list', { name: 'Open rooms' });
    const [room] = within(list).getAllByRole('link');
    const before = router?.url;
    const tap = async (): Promise<void> => {
      await fireEvent.pointerEnter(room!, { pointerType: 'touch' });
      await fireEvent.pointerDown(room!, { pointerType: 'touch' });
      await fireEvent.pointerLeave(room!, { pointerType: 'touch' });
      room!.click();
    };
    await tap();
    await waitFor(() => expect(canvas.queryByText('Pick a room to see who is in it.')).toBeNull());
    await expect(router?.url).toBe(before);
    await tap();
    await waitFor(() => expect(router?.url).toBe('/rooms/K4T9QZ'));
  },
};
export const InALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: [listed(ROOMS)],
  play: async ({ canvas, canvasElement }) => {
    const open = await canvas.findByRole('button', { name: 'open a room' });
    const card = canvasElement.querySelector('form[data-paper]')!;
    const badge = canvas.getByRole('link', { name: 'Your profile' });
    const back = canvas.getByRole('link', { name: 'Back' });
    await waitFor(() => expect(smallestGap([badge, open, card, back])).toBeGreaterThan(4));
  },
};
