import type { RoomSummary } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { IN_A_LOW_WINDOW } from '../../../../../stories/galaxy';
import { ROOMS } from '../../../../../stories/sample-rooms';
import { RoomDetails } from './room-details';

const [ONE_PLAYER, FULL, PLAYING, WITH_WATCHER] = ROOMS as [
  RoomSummary,
  RoomSummary,
  RoomSummary,
  RoomSummary,
];

const CROWDED: RoomSummary = {
  ...ONE_PLAYER,
  players: ['Mira', 'Juno', 'Nadja', 'Ravi', 'Lune', 'Finn', 'Okapi', 'Pablo'].map(
    (username, index) => ({ username, rank: 'a_plus', playing: index < 2, host: index === 0 }),
  ),
};

const meta: Meta<RoomDetails> = {
  title: 'Pages/Room listing/Features/Room details',
  component: RoomDetails,
  render: (args) => ({
    props: { ...args, space: css({ w: 'full', maxW: 'panel', p: 'section', bg: 'bg.canvas' }) },
    template: `<div data-galaxy [class]="space"><app-room-details [room]="room" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<RoomDetails>;

export const Open: Story = {
  args: { room: ONE_PLAYER },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Versus · 1 of 8 players')).toBeVisible();
    await expect(canvas.getByText('capital Sigma')).toBeInTheDocument();
    await expect(canvas.getByText('host')).toBeVisible();
  },
};
export const OnlyWatching: Story = {
  args: {
    room: { ...ONE_PLAYER, players: [{ username: 'uyi', rank: null, playing: false, host: true }] },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('unranked · host')).toBeVisible();
  },
};
export const PlayersAndWatchers: Story = { args: { room: WITH_WATCHER } };
export const Full: Story = {
  args: { room: FULL },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/ · full/)).toBeVisible();
  },
};
export const Many: Story = {
  args: { room: CROWDED },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('capital Alpha')).toHaveLength(8);
  },
};
export const ManyInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  args: { room: CROWDED },
  play: async ({ canvas }) => {
    const [first, second, third] = ['Mira', 'Juno', 'Nadja'].map((name) =>
      canvas.getByText(name).getBoundingClientRect(),
    );
    await expect(second!.top).toBe(first!.top);
    await expect(third!.top).toBeGreaterThan(first!.bottom);
  },
};
export const PlayingNow: Story = {
  args: { room: PLAYING },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/playing now/)).toBeVisible();
  },
};
export const TwoGuestsWithOneName: Story = {
  args: {
    room: {
      ...ONE_PLAYER,
      players: [
        { username: 'Guest-Ann', rank: null, playing: true, host: false },
        { username: 'Guest-Ann', rank: null, playing: true, host: true },
      ],
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(/^unranked/).map((note) => note.textContent)).toEqual([
      'unranked',
      'unranked · host',
    ]);
  },
};
