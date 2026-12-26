import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import { onPaper } from '../../../../../stories/galaxy';
import { ROOMS } from '../../../../../stories/sample-rooms';
import { ApiError, PENDING, serverSends, storyApp } from '../../../../../stories/story-app';
import { LiveCounts } from './live-counts';

const QUEUE = { queued: 1, playing: 14, waited: null };
const LIVE = { 'ranked:watch': QUEUE, 'rooms:watch': ROOMS };

const meta: Meta<LiveCounts> = {
  title: 'Pages/Multi menu/Features/Live counts',
  component: LiveCounts,
  decorators: onPaper,
  args: { place: 'ranked' },
};
export default meta;

type Story = StoryObj<LiveCounts>;

export const Ranked: Story = {
  decorators: [storyApp({ socket: LIVE })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('14')).toBeInTheDocument();
    await expect(canvas.getByText('player')).toBeInTheDocument();
  },
};
export const Rooms: Story = {
  args: { place: 'rooms' },
  decorators: [storyApp({ socket: LIVE })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('1 playing')).toBeInTheDocument();
    await expect(canvas.getByText('10')).toBeInTheDocument();
  },
};
export const NoRooms: Story = {
  args: { place: 'rooms' },
  decorators: [storyApp({ socket: { ...LIVE, 'rooms:watch': [] } })],
  play: async ({ canvas }) => {
    await canvas.findByText('0 playing');
  },
};
export const SomeoneJoinsTheQueue: Story = {
  decorators: [storyApp({ socket: LIVE })],
  play: async ({ canvas }) => {
    const count = await canvas.findByText('1');
    await expect(count.closest('[aria-live]')).toHaveAttribute('aria-live', 'off');
    serverSends('ranked:status', { queued: 2, playing: 14 });
    await canvas.findByText('2');
  },
};
export const Loading: Story = {
  decorators: [storyApp()],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the player counts' });
  },
};
export const NotLoaded: Story = {
  decorators: [storyApp({ socket: { ...LIVE, 'ranked:watch': new ApiError(503, 'Back soon.') } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('alert');
  },
};
export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ socket: { ...LIVE, 'ranked:watch': failsOnce(QUEUE) } })],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText('14');
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ socket: { ...LIVE, 'ranked:watch': failsOnce(PENDING) } })],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    const retry = canvas.getByRole('button', { name: 'try again' });
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
    await expect(retry).toHaveFocus();
  },
};
