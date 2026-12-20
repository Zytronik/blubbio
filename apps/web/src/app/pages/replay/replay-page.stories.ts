import { inject } from '@angular/core';
import { type ReplayFile, encodeReplayFile } from '@blubbio/shared';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { Toaster } from '../../features/toaster/toaster';
import type { ReplayEngine } from '../../core/replays/replay-engines';
import { gzip } from '../../core/replays/replay-bytes';
import { ReplayFileStore } from '../../core/replays/replay-file.store';
import { FROZEN_ENGINES } from '../../../replay-engines';
import { SPRINT_REPLAY } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { ReplayPage } from './replay-page';

const UNREACHABLE_RULES = 99;

async function openFile(file: ReplayFile): Promise<void> {
  const files = inject(ReplayFileStore);
  const bytes = await encodeReplayFile(file, gzip);
  await files.open(new Blob([bytes as BlobPart]));
}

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
  decorators: [storyApp({ init: () => openFile(SPRINT_REPLAY.file) })],
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole('button', { name: 'Download' }, { timeout: 5000 }),
    ).toBeInTheDocument();
  },
};
export const FileWontOpen: Story = {
  args: { gameId: undefined },
  decorators: [
    moduleMetadata({ imports: [Toaster] }),
    storyApp({
      init: () => {
        const files = inject(ReplayFileStore);
        const unreadable = new File(['BBR'], 'replay.bbr');
        unreadable.arrayBuffer = (): Promise<ArrayBuffer> =>
          Promise.reject(new Error('The file went away.'));
        return files.open(unreadable);
      },
    }),
  ],
  render: () => ({ template: `<app-replay-page /><app-toaster />` }),
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByText(/This replay couldn't be opened/),
    ).toBeInTheDocument();
  },
};
export const RulesWontLoad: Story = {
  args: { gameId: undefined },
  decorators: [
    storyApp({
      init: () => {
        FROZEN_ENGINES[UNREACHABLE_RULES] = (): Promise<ReplayEngine> =>
          Promise.reject(new Error('Offline.'));
        return openFile({ ...SPRINT_REPLAY.file, rulesVersion: UNREACHABLE_RULES });
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole('alert', {}, { timeout: 5000 }),
    ).toHaveTextContent("its rules couldn't be loaded");
  },
};
