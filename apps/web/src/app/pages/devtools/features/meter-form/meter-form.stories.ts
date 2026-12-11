import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { storyApp } from '../../../../../stories/story-app';
import { MeterForm } from './meter-form';

const meta: Meta<MeterForm> = {
  title: 'Pages/Devtools/Features/Meter form',
  component: MeterForm,
  decorators: [storyApp({ session: 'admin' })],
  args: { label: 'Combo', hint: 'Now 2', current: 2, min: 0, max: 99, set: fn() },
};
export default meta;

type Story = StoryObj<MeterForm>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { pending: true } };
export const Setting: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText('Combo'), '7');
    await userEvent.click(canvas.getByRole('button', { name: 'Set' }));
    await expect(args.set).toHaveBeenCalledWith(7);
  },
};
