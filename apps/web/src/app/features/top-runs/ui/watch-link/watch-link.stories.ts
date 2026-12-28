import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { inBothGalaxyLooks } from '../../../../../stories/galaxy';
import { storyApp } from '../../../../../stories/story-app';
import { WatchLink } from './watch-link';

const meta: Meta<WatchLink> = {
  title: 'Features/Top runs/UI/Watch link',
  component: WatchLink,
  decorators: [storyApp()],
  args: { gameId: 'game-1', what: 'simitomorrow, 0:40.762' },
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`<app-watch-link [gameId]="gameId" [what]="what" />`),
  }),
};
export default meta;

type Story = StoryObj<WatchLink>;

export const Watchable: Story = {
  play: async ({ canvas }) => {
    const [link] = await canvas.findAllByRole('link', { name: 'Watch simitomorrow, 0:40.762' });
    await expect(link).toHaveAttribute('href', expect.stringMatching(/\/replays\/game-1$/));
  },
};
export const WithoutAReplay: Story = {
  args: { gameId: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('link')).toBeNull();
    await expect(canvas.getAllByText('no replay')).toHaveLength(2);
  },
};
