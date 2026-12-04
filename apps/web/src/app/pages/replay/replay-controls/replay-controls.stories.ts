import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ReplayControls } from './replay-controls';

const meta: Meta<ReplayControls> = {
  title: 'Pages/Replay/Replay controls',
  component: ReplayControls,
  args: { playing: false, disabled: false, time: '0:12.345 / 0:45.000', speed: 1 },
  render: (args) => ({
    props: args,
    template: `<app-replay-controls [playing]="playing" [disabled]="disabled" [time]="time" [speed]="speed" />`,
  }),
};
export default meta;

type Story = StoryObj<ReplayControls>;

export const Paused: Story = {};
export const Playing: Story = { args: { playing: true } };
export const Fast: Story = { args: { playing: true, speed: 3 } };
// While the replay loads
export const Loading: Story = { args: { disabled: true, time: '0:00.000 / 0:45.000' } };
