import type { Meta, StoryObj } from '@storybook/angular-vite';
import { onPaper } from '../../../stories/galaxy';
import { StatBox } from './stat-box';

const meta: Meta<StatBox> = {
  title: 'UI/Stat box',
  component: StatBox,
  decorators: onPaper,
  args: { label: 'In the queue', stat: { value: '3', note: 'players' }, tone: 'outlined' },
};
export default meta;

type Story = StoryObj<StatBox>;

export const Outlined: Story = {};
export const Filled: Story = { args: { tone: 'filled' } };
export const Loading: Story = { args: { stat: null } };
export const FilledLoading: Story = { args: { tone: 'filled', stat: null } };
export const LongNote: Story = {
  args: { stat: { value: '0:41.087', note: 'a-player-with-quite-a-long-name-that-is-cut-off' } },
};
