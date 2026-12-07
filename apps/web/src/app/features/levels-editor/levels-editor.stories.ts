import type { Meta, StoryObj } from '@storybook/angular-vite';
import { userEvent, within } from 'storybook/test';
import type { Level } from '@blubbio/game';
import { LEVEL_LIMITS } from '@blubbio/shared';
import { LevelsEditor } from './levels-editor';

const FIRST: Level = {
  from: 0,
  messiness: 'regular',
  garbageDelay: 1000,
  pushEvery: null,
  pushRows: 1,
  scoreMultiplier: 100,
  attackMultiplier: 100,
};

const meta: Meta<LevelsEditor> = {
  title: 'Features/Levels editor',
  component: LevelsEditor,
  args: { labelledBy: 'levels' },
  render: (args) => ({
    props: args,
    template: `
      <span id="levels">Levels</span>
      <app-levels-editor [levels]="levels" [labelledBy]="labelledBy" />
    `,
  }),
};
export default meta;

type Story = StoryObj<LevelsEditor>;

export const OneLevel: Story = { args: { levels: [FIRST] } };
export const Rising: Story = {
  args: {
    levels: [
      FIRST,
      { ...FIRST, from: 40, garbageDelay: 900, scoreMultiplier: 125 },
      { ...FIRST, from: 90, messiness: 'bad', pushEvery: 12_000, scoreMultiplier: 150 },
      { ...FIRST, from: 150, messiness: 'worst', pushEvery: 7000, pushRows: 2 },
    ],
  },
};
export const RankedEscalating: Story = {
  args: {
    levels: [
      FIRST,
      { ...FIRST, from: 180_000, attackMultiplier: 150 },
      { ...FIRST, from: 240_000, attackMultiplier: 200 },
    ],
  },
};
export const Full: Story = {
  args: {
    levels: Array.from({ length: LEVEL_LIMITS.levels.max }, (_, index) => ({
      ...FIRST,
      from: index * 10_000,
    })),
  },
};
export const CurvesOpen: Story = {
  args: Rising.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: 'Generate from curves' }));
  },
};
