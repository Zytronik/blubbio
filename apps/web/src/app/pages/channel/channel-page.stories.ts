import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { CHANNEL_STATS, FRIENDS, NEWS, PLAYERS } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { ChannelPage } from './channel-page';

const meta: Meta<ChannelPage> = {
  title: 'Pages/Channel/Page',
  component: ChannelPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<ChannelPage>;

const live = {
  'GET channel/stats': CHANNEL_STATS,
  'GET channel/news': NEWS,
  'GET players/search': PLAYERS,
};

export const WithFriends: Story = {
  decorators: [storyApp({ api: { ...live, 'GET friends': FRIENDS } })],
  play: async ({ canvas }) => {
    const color = async (place: string): Promise<string> =>
      getComputedStyle(await canvas.findByText(place)).color;
    const [first, third, seventh] = [await color('#1'), await color('#3'), await color('#7')];
    await expect(new Set([first, third, seventh]).size).toBe(3);
  },
};
export const NoFriendsYet: Story = { decorators: [storyApp({ api: live })] };
export const Guest: Story = { decorators: [storyApp({ session: 'guest', api: live })] };
export const Searching: Story = {
  decorators: [storyApp({ api: { ...live, 'GET friends': FRIENDS } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole('searchbox'), 'g');
    await expect(await canvas.findByText('popcorn')).toBeInTheDocument();
  },
};
export const NoNewsYet: Story = {
  decorators: [storyApp({ api: { ...live, 'GET channel/news': [] } })],
};
export const Loading: Story = {
  decorators: [
    storyApp({
      api: { 'GET channel/stats': PENDING, 'GET channel/news': PENDING, 'GET friends': PENDING },
    }),
  ],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      api: {
        'GET channel/stats': new ApiError(500, 'Something went wrong.'),
        'GET channel/news': new ApiError(500, 'Something went wrong.'),
      },
    }),
  ],
};
export const NoPlayerFound: Story = {
  decorators: [storyApp({ api: { ...live, 'GET friends': FRIENDS, 'GET players/search': [] } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole('searchbox'), 'nobody');
    await expect(await canvas.findByText('No player found.')).toBeInTheDocument();
  },
};
