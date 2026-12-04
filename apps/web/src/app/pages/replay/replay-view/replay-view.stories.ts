import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SPRINT_REPLAY, VERSUS_REPLAY, VERSUS_ROUND_REPLAY } from '../../../../stories/sample-data';
import { storyApp } from '../../../../stories/story-app';
import { ReplayView } from './replay-view';

const meta: Meta<ReplayView> = {
  title: 'Pages/Replay/Replay view',
  component: ReplayView,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
  args: { replay: SPRINT_REPLAY, startAt: 0 },
  render: (args) => ({
    props: args,
    template: `<app-replay-view [replay]="replay" [startAt]="startAt" />`,
  }),
};
export default meta;

type Story = StoryObj<ReplayView>;

// Paused at the start; Space plays it.
export const Sprint: Story = {};
export const Midway: Story = { args: { startAt: 20_000 } };
// Paused where it ended; playing starts over.
export const AtTheEnd: Story = { args: { startAt: SPRINT_REPLAY.file.duration } };
export const Versus: Story = { args: { replay: VERSUS_REPLAY, startAt: 15_000 } };
// One round of several: the left column lists the match's rounds.
export const MatchRound: Story = { args: { replay: VERSUS_ROUND_REPLAY } };
export const OpponentsSide: Story = { args: { replay: { ...VERSUS_REPLAY, seat: 1 } } };
// From a file: no link to share
export const FromFile: Story = {
  args: { replay: { ...SPRINT_REPLAY, gameId: null, series: [] } },
};
export const OldRules: Story = {
  args: { replay: { ...SPRINT_REPLAY, file: { ...SPRINT_REPLAY.file, rulesVersion: 999 } } },
};
