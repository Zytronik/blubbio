import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SpeedSlider } from './speed-slider';

const meta: Meta<SpeedSlider> = {
  title: 'Pages/Replay/UI/Speed slider',
  component: SpeedSlider,
  args: { speed: 1 },
  render: (args) => ({ props: args, template: `<app-speed-slider [(speed)]="speed" />` }),
};
export default meta;

type Story = StoryObj<SpeedSlider>;

export const Normal: Story = {};
export const Slowest: Story = { args: { speed: 0.1 } };
export const Slow: Story = { args: { speed: 0.5 } };
export const Fastest: Story = { args: { speed: 10 } };
