import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SPRINT_REPLAY, VERSUS_MATCH_REPLAY, VERSUS_REPLAY } from '../../../../stories/sample-data';
import { storyApp } from '../../../../stories/story-app';
import { ReplayView } from './replay-view';

const meta: Meta<ReplayView> = {
  title: 'Pages/Replay/Replay view',
  component: ReplayView,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
  args: { replay: SPRINT_REPLAY, startRound: 0, startAt: 0 },
  render: (args) => ({
    props: args,
    template: `<app-replay-view [replay]="replay" [startRound]="startRound" [startAt]="startAt" />`,
  }),
};
export default meta;

type Story = StoryObj<ReplayView>;

// Paused at the start; Space plays it.
export const Sprint: Story = {};
export const Midway: Story = { args: { startAt: 20_000 } };
// Paused where it ended; playing starts over.
export const AtTheEnd: Story = { args: { startAt: SPRINT_REPLAY.file.rounds[0]?.duration } };
export const Versus: Story = { args: { replay: VERSUS_REPLAY, startAt: 15_000 } };
// A match of several rounds: the left column lists them, and each plays on into the next.
export const Match: Story = { args: { replay: VERSUS_MATCH_REPLAY } };
// From a shared link to round 3
export const LaterRound: Story = { args: { replay: VERSUS_MATCH_REPLAY, startRound: 2 } };
export const OpponentsSide: Story = { args: { replay: { ...VERSUS_REPLAY, seat: 1 } } };
// From a file: no link to share
export const FromFile: Story = {
  args: { replay: { ...VERSUS_MATCH_REPLAY, gameId: null } },
};
export const OldRules: Story = {
  args: { replay: { ...SPRINT_REPLAY, file: { ...SPRINT_REPLAY.file, rulesVersion: 999 } } },
};
