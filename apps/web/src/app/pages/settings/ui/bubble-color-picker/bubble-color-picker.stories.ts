import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_BUBBLE_COLORS } from '@blubbio/shared';
import { BubbleColorPicker } from './bubble-color-picker';

const meta: Meta<BubbleColorPicker> = {
  title: 'Pages/Settings/UI/Bubble color picker',
  component: BubbleColorPicker,
  args: { colors: DEFAULT_BUBBLE_COLORS, disabled: false },
};
export default meta;

type Story = StoryObj<BubbleColorPicker>;

export const Brightest: Story = {};
export const AlikeColors: Story = { args: { colors: { hue: 170, colorfulness: 100 } } };
export const Muted: Story = { args: { colors: { hue: 60, colorfulness: 35 } } };
export const Disabled: Story = { args: { disabled: true } };
