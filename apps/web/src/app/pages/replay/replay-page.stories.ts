import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { ReplayPage } from './replay-page';

const meta: Meta<ReplayPage> = {
  title: 'Pages/Replay/Page',
  component: ReplayPage,
  parameters: { layout: 'fullscreen' },
  args: { gameId: 'game-1' },
  render: (args) => ({
    props: args,
    template: `<app-replay-page [gameId]="gameId" />`,
  }),
};
export default meta;

type Story = StoryObj<ReplayPage>;

// The replay itself: see Replay view.
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET games/game-1/replay': PENDING } })],
};
export const NotKept: Story = {
  decorators: [
    storyApp({
      api: {
        'GET games/game-1/replay': new ApiError(404, "This game wasn't kept as a replay."),
      },
    }),
  ],
};
// /replays/file with no file opened
export const NoFile: Story = {
  args: { gameId: undefined },
  decorators: [storyApp()],
};
