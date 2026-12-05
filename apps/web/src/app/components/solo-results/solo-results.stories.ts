import type { Meta, StoryObj } from '@storybook/angular-vite';
import {
  HIGHSCORE_RESULT,
  SPRINT_RESULT,
  SURVIVAL_HEAD_START_RESULT,
  SURVIVAL_RESULT,
} from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { SoloResults } from './solo-results';

const meta: Meta<SoloResults> = {
  title: 'Components/Solo results',
  component: SoloResults,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
  args: { result: SPRINT_RESULT, note: null },
  render: (args) => ({
    props: args,
    template: `<app-solo-results [result]="result" [note]="note" />`,
  }),
};
export default meta;

type Story = StoryObj<SoloResults>;

export const Won: Story = {};
export const WithNote: Story = {
  args: { note: "New personal best, 0:02.310 faster! You're #2." },
};
// Points, with the level reached
export const Highscore: Story = {
  args: { result: HIGHSCORE_RESULT, note: "New personal best, 1,210 more points! You're #2." },
};
// Saved when it ends by dying: the time survived
export const Survival: Story = {
  args: { result: SURVIVAL_RESULT, note: "New personal best, 0:12.400 longer! You're #5." },
};
// The time reached on the levels, and where the run started
export const SurvivalHeadStart: Story = {
  args: { result: SURVIVAL_HEAD_START_RESULT, note: "Your first survival! You're #3." },
};
export const ToppedOut: Story = {
  args: {
    result: { ...SPRINT_RESULT, summary: { ...SPRINT_RESULT.summary, status: 'lost' } },
    note: "This run isn't saved. Download the replay to keep it.",
  },
};
