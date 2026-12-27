import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  SPRINT_REPLAY,
  VERSUS_MATCH_REPLAY,
  VERSUS_REPLAY,
} from '../../../../../stories/sample-data';
import { storyApp } from '../../../../../stories/story-app';
import { ReplayView } from './replay-view';

const meta: Meta<ReplayView> = {
  title: 'Pages/Replay/Features/Replay view',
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

export const Sprint: Story = {};
export const Midway: Story = { args: { startAt: 20_000 } };
export const AtTheEnd: Story = { args: { startAt: SPRINT_REPLAY.file.rounds[0]?.duration } };
export const Versus: Story = { args: { replay: VERSUS_REPLAY, startAt: 15_000 } };
export const Match: Story = { args: { replay: VERSUS_MATCH_REPLAY } };
export const LaterRound: Story = { args: { replay: VERSUS_MATCH_REPLAY, startRound: 2 } };
export const BetweenRounds: Story = {
  args: {
    replay: VERSUS_MATCH_REPLAY,
    startAt: VERSUS_MATCH_REPLAY.file.rounds[0]!.duration - 100,
  },
  play: async ({ canvas, canvasElement }) => {
    const play = await canvas.findByRole('button', { name: 'Play' });
    await waitFor(() => expect(play).toBeEnabled(), { timeout: 5000 });
    await userEvent.click(play);
    const over = (): Element | null => canvasElement.querySelector('p[role="status"]');
    await waitFor(() => expect(over()).toBeVisible(), { timeout: 5000 });
  },
};
export const OpponentsSide: Story = { args: { replay: { ...VERSUS_REPLAY, seat: 1 } } };
export const MatchFromTheOtherSide: Story = {
  args: { replay: { ...VERSUS_MATCH_REPLAY, seat: 1 } },
};
export const SwitchingSides: Story = {
  args: { replay: VERSUS_MATCH_REPLAY },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', { name: /^Round 2/ })).toHaveTextContent('Lost');
    await userEvent.click(canvas.getByRole('button', { name: 'Watch Guest-a8b3cd' }));
    await expect(canvas.getByRole('button', { name: /^Round 2/ })).toHaveTextContent('Won');
    await expect(canvas.getByRole('button', { name: 'Watch Guest-a8b3cd' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  },
};
export const FromFile: Story = {
  args: { replay: { ...VERSUS_MATCH_REPLAY, gameId: null } },
};
export const OldRules: Story = {
  args: { replay: { ...SPRINT_REPLAY, file: { ...SPRINT_REPLAY.file, rulesVersion: 999 } } },
};
