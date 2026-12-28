import { type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  pointAt,
  smallestGap,
} from '../../../stories/galaxy';
import { IN_THE_QUEUE } from '../../../stories/ranked-queue';
import { PROFILE, STANDING } from '../../../stories/sample-data';
import { ROOMS } from '../../../stories/sample-rooms';
import { ApiError, storyApp } from '../../../stories/story-app';
import { MultiMenuPage } from './multi-menu-page';

const API = { 'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING } };
const LIVE = {
  api: API,
  socket: { 'ranked:watch': { queued: 3, playing: 14, waited: null }, 'rooms:watch': ROOMS },
};

const meta: Meta<MultiMenuPage> = {
  title: 'Pages/Multi menu/Page',
  component: MultiMenuPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<MultiMenuPage>;

export const Ranked: Story = {
  decorators: [storyApp(LIVE)],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'Ranked' });
    await canvas.findByText('14');
    await expect(canvas.getByRole('link', { name: 'Open Ranked' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/multi\/ranked$/),
    );
    await expect(canvas.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/$/),
    );
  },
};
export const RoomsPicked: Story = {
  decorators: [storyApp(LIVE)],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Rooms/ }));
    await canvas.findByRole('heading', { name: 'Rooms' });
    await canvas.findByText('Open rooms');
    await expect(canvas.getByRole('link', { name: 'Open Rooms' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/multi\/rooms$/),
    );
  },
};
export const AMouseMovingOnTheWayIn: Story = {
  decorators: [storyApp(LIVE)],
  play: async ({ canvas }) => {
    const rooms = await canvas.findByRole('link', { name: /^Rooms/ });
    await fireEvent.pointerMove(rooms, { pointerType: 'mouse' });
    await new Promise(requestAnimationFrame);
    await expect(canvas.getByRole('heading', { name: 'Ranked' })).toBeInTheDocument();
    await canvas.findByRole('heading', { name: 'Rooms' }, { timeout: 3000 });
  },
};
export const Guest: Story = { decorators: [storyApp({ ...LIVE, session: 'guest' })] };
export const CountsLoading: Story = {
  decorators: [storyApp({ api: API })],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the player counts' });
  },
};
export const CountsNotLoaded: Story = {
  decorators: [
    storyApp({
      api: API,
      socket: {
        'ranked:watch': new ApiError(503, 'Back soon.'),
        'rooms:watch': new ApiError(503, 'Back soon.'),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
  },
};
export const RoomsInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: [storyApp(LIVE)],
  play: async ({ canvas, canvasElement }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Rooms/ }));
    const go = await canvas.findByRole('link', { name: 'Open Rooms' });
    const card = canvasElement.querySelector('section[data-paper]')!;
    const back = canvas.getByRole('link', { name: 'Back' });
    const badge = canvas.getByRole('link', { name: 'Your profile' });
    await waitFor(() => expect(smallestGap([badge, card, go, back])).toBeGreaterThan(4));
  },
};
export const WaitingForARankedMatch: Story = {
  globals: ON_A_PHONE,
  decorators: [
    storyApp({ ...IN_THE_QUEUE, api: API, socket: { ...LIVE.socket, ...IN_THE_QUEUE.socket } }),
  ],
  play: async ({ canvas }) => {
    const bar = (await canvas.findByRole('status')).closest('[data-galaxy]')!;
    const go = canvas.getByRole('link', { name: 'Open Ranked' });
    await waitFor(() => {
      scrollTo(0, document.documentElement.scrollHeight);
      const { bottom } = go.getBoundingClientRect();
      return expect(bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().top);
    });
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp(LIVE)],
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector('section[data-paper]')!;
    const go = await canvas.findByRole('link', { name: 'Open Ranked' });
    await waitFor(() => expect(smallestGap([card, go])).toBeGreaterThan(40), { timeout: 3000 });
  },
};
export const RoomsOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp(LIVE)],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Rooms/ }));
    await canvas.findByRole('heading', { name: 'Rooms' });
  },
};
export const OnATablet: Story = { globals: ON_A_TABLET, decorators: [storyApp(LIVE)] };
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [storyApp(LIVE)],
  play: async ({ canvas, canvasElement }) => {
    const badge = await canvas.findByRole('link', { name: 'Your profile' });
    const card = canvasElement.querySelector('section[data-paper]')!;
    const go = canvas.getByRole('link', { name: 'Open Ranked' });
    const back = canvas.getByRole('link', { name: 'Back' });
    await waitFor(() => expect(smallestGap([badge, card, go, back])).toBeGreaterThan(8), {
      timeout: 3000,
    });
  },
};
