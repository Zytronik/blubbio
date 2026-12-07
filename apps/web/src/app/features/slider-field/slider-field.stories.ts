import type { Meta, StoryObj } from '@storybook/angular-vite';
import { SliderField } from './slider-field';

const meta: Meta<SliderField> = {
  title: 'Features/Slider field',
  component: SliderField,
  args: {
    label: 'Aim speed',
    hint: 'How fast the cannon turns.',
    unit: ' °/s',
    min: 10,
    max: 240,
    defaultValue: 60,
    value: 60,
  },
};
export default meta;

type Story = StoryObj<SliderField>;

export const AtDefault: Story = {};
export const Changed: Story = { args: { value: 120 } };
export const WithoutHint: Story = {
  args: { label: 'Music', hint: undefined, unit: ' %', min: 0, max: 100, defaultValue: 50 },
};
export const Disabled: Story = { args: { value: 120, disabled: true } };
export const Inline: Story = { args: { value: 120, inline: true } };
export const Pending: Story = { args: { value: 120, pending: true } };
