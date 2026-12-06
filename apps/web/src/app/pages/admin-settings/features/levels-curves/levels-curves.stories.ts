import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { Curve, LevelCurves as Curves } from '@blubbio/shared';
import { LevelsCurves } from './levels-curves';

function flat(value: number): Curve {
  return { from: value, to: value, start: 0, end: 0, shape: 'linear' };
}

// Survival's first template: a row every 8 s down to 1 s by 6:30, messier every minute
const SURVIVAL: Curves = {
  every: 30_000,
  until: 390_000,
  curves: {
    garbageDelay: flat(1000),
    pushEvery: { from: 8000, to: 1000, start: 0, end: 390_000, shape: 'geometric' },
    pushRows: { from: 1, to: 3, start: 180_000, end: 300_000, shape: 'linear' },
    aimLine: flat(100),
    landing: flat(100),
    scoreMultiplier: flat(100),
  },
  messiness: [
    { from: 0, messiness: 'clean' },
    { from: 60_000, messiness: 'regular' },
    { from: 120_000, messiness: 'bad' },
    { from: 180_000, messiness: 'worst' },
  ],
};

const meta: Meta<LevelsCurves> = {
  title: 'Pages/Admin settings/Features/Levels curves',
  component: LevelsCurves,
  args: { curves: SURVIVAL },
  render: (args) => ({
    props: args,
    template: `<app-levels-curves [(curves)]="curves" />`,
  }),
};
export default meta;

type Story = StoryObj<LevelsCurves>;

export const Survival: Story = {};
// Fading aim guides over a minute, no rows pushed
export const NoPushing: Story = {
  args: {
    curves: {
      ...SURVIVAL,
      until: 90_000,
      curves: {
        ...SURVIVAL.curves,
        pushEvery: null,
        pushRows: flat(1),
        aimLine: { from: 100, to: 0, start: 0, end: 90_000, shape: 'fastStart' },
        landing: { from: 100, to: 0, start: 30_000, end: 90_000, shape: 'slowStart' },
      },
      messiness: [{ from: 0, messiness: 'regular' }],
    },
  },
};
// A level every second for 6:30 is far more than 100 levels.
export const TooManyLevels: Story = { args: { curves: { ...SURVIVAL, every: 1000 } } };
