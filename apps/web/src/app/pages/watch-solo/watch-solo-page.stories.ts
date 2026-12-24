import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { LIVE_SOLO } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { WatchSoloPage } from './watch-solo-page';

const meta: Meta<WatchSoloPage> = {
  title: 'Pages/Watch solo/Page',
  component: WatchSoloPage,
  parameters: { layout: 'fullscreen' },
  args: { mode: 'sprint', playerId: 'user-2' },
  render: (args) => ({
    props: args,
    template: `<app-watch-solo-page [mode]="mode" [playerId]="playerId" />`,
  }),
};
export default meta;

type Story = StoryObj<WatchSoloPage>;

export const FriendsGame: Story = {
  args: { mode: null },
  decorators: [
    storyApp({ session: 'user', socket: { 'watch:solo': { ok: true, game: LIVE_SOLO } } }),
  ],
};
export const Watching: Story = {
  decorators: [
    storyApp({ session: 'admin', socket: { 'watch:solo': { ok: true, game: LIVE_SOLO } } }),
  ],
  play: async ({ canvas }) => {
    const { username } = LIVE_SOLO.player;
    await expect(
      await canvas.findByRole('link', { name: username }, { timeout: 15_000 }),
    ).toBeInTheDocument();
  },
};
export const NotPlaying: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      socket: { 'watch:solo': { ok: false, error: "They aren't playing right now." } },
    }),
  ],
};
export const Joining: Story = { decorators: [storyApp({ session: 'admin' })] };
export const FromTheStart: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      socket: { 'watch:solo': { ok: true, game: { ...LIVE_SOLO, t: 0, inputs: [] } } },
    }),
  ],
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(/^[1-3]$/, {}, { timeout: 5000 }),
    ).toBeTruthy();
  },
};
