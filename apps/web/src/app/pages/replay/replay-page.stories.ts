import { inject } from '@angular/core';
import { encodeReplayFile } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { gzip } from '../../core/replays/replay-bytes';
import { ReplayFileStore } from '../../core/replays/replay-file.store';
import { SPRINT_REPLAY } from '../../../stories/sample-data';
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
export const NoFile: Story = {
  args: { gameId: undefined },
  decorators: [storyApp()],
};
export const FromAFile: Story = {
  args: { gameId: undefined },
  decorators: [
    storyApp({
      init: () => {
        const files = inject(ReplayFileStore);
        void encodeReplayFile(SPRINT_REPLAY.file, gzip).then((bytes) =>
          files.open(new Blob([bytes as BlobPart])),
        );
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole('button', { name: 'Download' }, { timeout: 5000 }),
    ).toBeInTheDocument();
  },
};
