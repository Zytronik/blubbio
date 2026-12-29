import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { inBothGalaxyLooks, ON_A_PHONE } from '../../../stories/galaxy';
import { StatList } from './stat-list';

const meta: Meta<StatList> = {
  title: 'UI/Stat list',
  component: StatList,
  args: {
    columns: 'four',
    stats: [
      { label: 'Runs', value: '1,204' },
      { label: 'Time played', value: '42 h' },
      { label: 'Best combo', value: 9 },
      { label: 'Average', value: '0:41.870' },
    ],
  },
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(
      `<app-stat-list style="flex: 1" [stats]="stats" [columns]="columns" />`,
    ),
  }),
};
export default meta;

type Story = StoryObj<StatList>;

export const ThreeColumns: Story = { args: { columns: 'three' } };
export const FourColumns: Story = {};
export const OnAPhone: Story = { globals: ON_A_PHONE };
export const LongLabelsOnAPhone: Story = {
  args: {
    columns: 'three',
    stats: [
      { label: 'Cleared', value: 643 },
      { label: 'Largest clear', value: 8 },
      { label: 'Perfect clears', value: 0 },
    ],
  },
  globals: ON_A_PHONE,
  play: async ({ canvas }) => {
    for (const label of canvas.getAllByText('Perfect clears')) {
      await expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
    }
  },
};
