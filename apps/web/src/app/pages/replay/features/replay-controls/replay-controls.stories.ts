import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ReplayControls } from './replay-controls';

const meta: Meta<ReplayControls> = {
  title: 'Pages/Replay/Features/Replay controls',
  component: ReplayControls,
  args: {
    playing: false,
    disabled: false,
    time: '0:12.345 / 0:45.000',
    speed: 1,
    rounds: null,
    autoplay: true,
  },
  render: (args) => ({
    props: args,
    template: `<app-replay-controls [playing]="playing" [disabled]="disabled" [time]="time" [speed]="speed" [rounds]="rounds" [autoplay]="autoplay" />`,
  }),
};
export default meta;

type Story = StoryObj<ReplayControls>;

export const Paused: Story = {};
export const Playing: Story = { args: { playing: true } };
export const Fast: Story = { args: { playing: true, speed: 3 } };
// While the replay loads
export const Loading: Story = { args: { disabled: true, time: '0:00.000 / 0:45.000' } };
// A match: round buttons on the outside, the first round has none before it.
export const FirstRound: Story = { args: { rounds: { previous: false, next: true } } };
export const MiddleRound: Story = { args: { rounds: { previous: true, next: true } } };
export const LastRound: Story = { args: { rounds: { previous: true, next: false } } };
// Stops at the end of each round
export const AutoplayOff: Story = {
  args: { rounds: { previous: true, next: true }, autoplay: false },
};
