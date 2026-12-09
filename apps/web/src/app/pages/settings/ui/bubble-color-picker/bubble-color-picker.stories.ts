import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_SETTINGS } from '@blubbio/shared';
import { BubbleColorPicker } from './bubble-color-picker';

const OWN = { ...DEFAULT_SETTINGS.bubbles, own: true };

const meta: Meta<BubbleColorPicker> = {
  title: 'Pages/Settings/UI/Bubble color picker',
  component: BubbleColorPicker,
  args: { colors: OWN },
};
export default meta;

type Story = StoryObj<BubbleColorPicker>;

export const Brightest: Story = {};
export const AlikeColors: Story = { args: { colors: { ...OWN, hue: 170 } } };
export const Muted: Story = { args: { colors: { ...OWN, hue: 60, colorfulness: 35 } } };
export const ClassicColors: Story = { args: { colors: DEFAULT_SETTINGS.bubbles } };
