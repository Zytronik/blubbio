import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent } from 'storybook/test';
import { css, cx } from 'styled-system/css';
import { ON_A_PHONE } from '../../../stories/galaxy';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { RANKED_STATS, overDays } from '../../../stories/sample-profile';
import { TrendGraph } from './trend-graph';

const space = css({ p: 'section', bg: 'bg.canvas', color: 'fg.default' });

const meta: Meta<TrendGraph> = {
  title: 'UI/Trend graph',
  component: TrendGraph,
  args: {
    values: RANKED_STATS.ratings,
    caption: 'Rating over time',
    format: String,
    scale: (value) => String(Math.round(value)),
    better: 'higher',
    until: null,
  },
  render: (args) => ({
    props: { ...args, space: cx(PLANET_COLORS.ranked, space) },
    template: `
      <div data-galaxy [class]="space">
        <app-trend-graph
          [values]="values"
          [caption]="caption"
          [format]="format"
          [scale]="scale"
          [better]="better"
          [until]="until"
        />
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<TrendGraph>;

export const HigherIsBetter: Story = {
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('img', {
        name: /^Rating over time: from 1398 on .+ to 1512, best 1530$/,
      }),
    ).toBeInTheDocument();
  },
};
export const LowerIsBetter: Story = {
  args: {
    values: overDays([25, 48], [24, 44], [11, 39], [2, 31]),
    better: 'lower',
    caption: 'Personal best over time',
    format: (value) => `${value} s`,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: /best 31 s$/ })).toBeInTheDocument();
    const fastest = canvas.getByText('31').getBoundingClientRect().top;
    await expect(fastest).toBeLessThan(canvas.getByText('48').getBoundingClientRect().top);
  },
};
export const AfterALongPause: Story = {
  args: { values: overDays([90, 1500], [89.9, 1460], [89.8, 1530], [2, 1510], [1.9, 1560]) },
};
export const AFinishedSeason: Story = {
  args: { values: overDays([39, 1400], [35, 1450]), until: overDays([30, 0])[0]!.at },
  play: async ({ canvas }) => {
    await expect(canvas.queryByText('Today')).toBeNull();
  },
};
export const StartedToday: Story = {
  args: { values: overDays([0.05, 1500], [0.04, 1540], [0.02, 1525]) },
};
export const OneValue: Story = {
  args: { values: overDays([3, 4941]) },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText('4941')).toHaveLength(1);
  },
};
export const Pointed: Story = {
  play: async ({ canvas }) => {
    const graph = canvas.getByRole('img');
    const plot = graph.children[1]!;
    const { left, top } = plot.getBoundingClientRect();
    await fireEvent.pointerMove(plot, { clientX: left + 1, clientY: top + 20 });
    await expect(graph).toHaveTextContent(/1398\s*\w+ \d+/);
  },
};
export const OnAPhone: Story = { globals: ON_A_PHONE };
