import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { PracticeBoard } from './practice-board';

const meta: Meta<PracticeBoard> = {
  title: 'Pages/Settings/Features/Practice board',
  component: PracticeBoard,
};
export default meta;

type Story = StoryObj<PracticeBoard>;

export const Waiting: Story = {
  decorators: [storyApp()],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText('Click to try your settings')).toBeInTheDocument();
  },
};
export const Playing: Story = {
  decorators: [storyApp()],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('Click to try your settings');
    await userEvent.click(canvas.getByRole('application', { name: 'Practice board' }));
    await expect(canvas.queryByText('Click to try your settings')).not.toBeInTheDocument();
  },
};
export const Loading: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET game-settings/highscore': PENDING } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('status')).toBeInTheDocument();
  },
};
export const LoadFailed: Story = {
  decorators: [
    storyApp({
      session: 'user',
      api: { 'GET game-settings/highscore': new ApiError(500, 'Down') },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toBeInTheDocument();
  },
};
