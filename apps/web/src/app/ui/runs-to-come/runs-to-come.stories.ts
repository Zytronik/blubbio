import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { type RowsLook, RunsToCome } from './runs-to-come';

const ROWS: RowsLook = {
  planets: 0,
  board: css({ display: 'block' }),
  list: css({ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8' }),
  places: [],
  otherPlaces: css({ gridColumn: '1 / -1' }),
  toCome: css({ minH: 'run', rounded: 'full', bg: 'bg.surface' }),
};
const planet = css({ display: 'grid', aspectRatio: 'round' });

const meta: Meta<RunsToCome> = {
  title: 'UI/Runs to come',
  component: RunsToCome,
  render: (args) => ({
    props: { ...args, space: css({ maxW: 'panel', p: 'section', bg: 'bg.canvas' }) },
    template: `<div data-galaxy><div [class]="space"><app-runs-to-come [look]="look" /></div></div>`,
  }),
};
export default meta;

type Story = StoryObj<RunsToCome>;

export const Rows: Story = { args: { look: ROWS } };
export const PlanetsFirst: Story = {
  args: { look: { ...ROWS, planets: 3, places: [planet, planet, planet] } },
};
