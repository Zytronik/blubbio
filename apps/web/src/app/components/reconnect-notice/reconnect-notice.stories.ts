import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ReconnectNotice } from './reconnect-notice';

const meta: Meta<ReconnectNotice> = {
  title: 'Components/Reconnect notice',
  component: ReconnectNotice,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<ReconnectNotice>;

export const Counting: Story = {
  args: { away: { username: 'Gainz', leavesAt: performance.now() + 12_000 } },
};
export const TimeUp: Story = {
  args: { away: { username: 'Gainz', leavesAt: performance.now() - 1000 } },
};
