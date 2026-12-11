import type { Meta, StoryObj } from '@storybook/angular-vite';
import { DEFAULT_SETTINGS, heptagonColors } from '@blubbio/shared';
import { RAINBOW } from '@blubbio/game';
import { storyApp } from '../../../../../stories/story-app';
import { BubbleRow } from './bubble-row';

const COLORS = heptagonColors({ ...DEFAULT_SETTINGS.bubbles, own: true });

const meta: Meta<BubbleRow> = {
  title: 'Pages/Devtools/UI/Bubble row',
  component: BubbleRow,
  decorators: [storyApp()],
  args: {
    label: 'Row 1',
    colors: COLORS,
    bubbles: [
      { label: 'color 1', cell: 0 },
      { label: 'empty', cell: null },
      { label: 'color 3', cell: 2, selected: true },
      { label: 'rainbow', cell: RAINBOW },
      { label: 'color 7', cell: 6 },
    ],
  },
};
export default meta;

type Story = StoryObj<BubbleRow>;

export const Default: Story = {};
export const Offset: Story = { args: { offset: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { pending: true } };
export const SomeUnavailable: Story = {
  args: {
    bubbles: [
      { label: 'color 1', cell: 0 },
      { label: 'color 2', cell: 1, disabled: true },
      { label: 'empty', cell: null, disabled: true },
    ],
  },
};
