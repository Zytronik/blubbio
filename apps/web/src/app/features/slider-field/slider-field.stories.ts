import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { inBothGalaxyLooks, smallestGap } from '../../../stories/galaxy';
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
export const LabelStaysClearOfTheSlider: Story = {
  args: { label: 'Sounds of the other player', hint: undefined, unit: ' %' },
  render: (args) => ({
    props: args,
    template: `<div data-testid="row"><app-slider-field [label]="label" [unit]="unit" [min]="min" [max]="max" [defaultValue]="defaultValue" [value]="value" /></div>`,
  }),
  play: async ({ canvas }) => {
    const label = document.createRange();
    label.selectNodeContents(canvas.getByText('Sounds of the other player'));
    const parts = [label, canvas.getByRole('slider')];
    for (let width = 300; width <= 600; width += 20) {
      canvas.getByTestId('row').style.width = `${width}px`;
      await expect(smallestGap(parts)).toBeGreaterThanOrEqual(0);
    }
  },
};
export const Disabled: Story = { args: { value: 120, disabled: true } };
export const Inline: Story = { args: { value: 120, inline: true } };
export const Pending: Story = { args: { value: 120, pending: true } };
export const InTheGalaxy: Story = {
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(
      `<app-slider-field [label]="label" [hint]="hint" [unit]="unit" [min]="min" [max]="max" [defaultValue]="defaultValue" [value]="value" />`,
    ),
  }),
};
