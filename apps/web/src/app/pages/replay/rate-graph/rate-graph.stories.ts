import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RateGraph } from './rate-graph';

// Bursts of fast shots between slower stretches
const SHOTS = Array.from({ length: 120 }, (_, i) => i * 400 + (i % 10 < 4 ? 0 : 150 * (i % 10)));

const meta: Meta<RateGraph> = {
  title: 'Pages/Replay/Rate graph',
  component: RateGraph,
  args: {
    shots: SHOTS,
    landings: [],
    koAt: null,
    duration: 50_000,
    t: 18_000,
    window: 1500,
    marks: false,
  },
  render: (args) => ({
    props: args,
    template: `<app-rate-graph [shots]="shots" [landings]="landings" [koAt]="koAt" [duration]="duration" [t]="t" [window]="window" [marks]="marks" />`,
  }),
};
export default meta;

type Story = StoryObj<RateGraph>;

export const Sprint: Story = {};
export const NarrowWindow: Story = { args: { window: 500 } };
export const WideWindow: Story = { args: { window: 5000 } };
export const GarbageAndKnockout: Story = {
  args: { landings: [8000, 8000, 21_000, 33_500], koAt: 47_200 },
};
export const NoShots: Story = { args: { shots: [], t: 0 } };
// After a number key: where each one jumps
export const NumberKeyMarks: Story = { args: { marks: true } };
