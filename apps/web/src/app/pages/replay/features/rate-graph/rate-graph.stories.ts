import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RateGraph } from './rate-graph';

// Bursts of fast shots between slower stretches
const SHOTS = Array.from({ length: 120 }, (_, i) => i * 400 + (i % 10 < 4 ? 0 : 150 * (i % 10)));
// Most shots clear nothing; every few clear 3 to 9
const CLEARED = SHOTS.map((_, i) => (i % 3 === 0 ? 3 + (i % 7) : 0));

const meta: Meta<RateGraph> = {
  title: 'Pages/Replay/Features/Rate graph',
  component: RateGraph,
  args: {
    shots: SHOTS,
    cleared: CLEARED,
    reading: 'cleared',
    landings: [],
    koAt: null,
    duration: 50_000,
    t: 18_000,
    window: 1500,
    marks: false,
  },
  render: (args) => ({
    props: args,
    template: `<app-rate-graph [shots]="shots" [cleared]="cleared" [reading]="reading" [landings]="landings" [koAt]="koAt" [duration]="duration" [t]="t" [window]="window" [marks]="marks" />`,
  }),
};
export default meta;

type Story = StoryObj<RateGraph>;

// Bubbles cleared per second, the default
export const Sprint: Story = {};
export const Shots: Story = { args: { reading: 'shots' } };
export const NarrowWindow: Story = { args: { window: 500 } };
export const WideWindow: Story = { args: { window: 5000 } };
export const GarbageAndKnockout: Story = {
  args: { landings: [8000, 8000, 21_000, 33_500], koAt: 47_200 },
};
export const NoShots: Story = { args: { shots: [], t: 0 } };
// After a number key: where each one jumps
export const NumberKeyMarks: Story = { args: { marks: true } };
