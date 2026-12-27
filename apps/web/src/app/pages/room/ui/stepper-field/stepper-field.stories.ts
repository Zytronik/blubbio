import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { onPaper } from '../../../../../stories/galaxy';
import { StepperField } from './stepper-field';

const meta: Meta<StepperField> = {
  title: 'Pages/Room/UI/Stepper field',
  component: StepperField,
  decorators: onPaper,
  args: { label: 'First to', min: 1, max: 100, value: 3, stepped: fn() },
};
export default meta;

type Story = StoryObj<StepperField>;

export const Stepping: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'First to: one more' }));
    await expect(args.stepped).toHaveBeenLastCalledWith(4);
    await userEvent.click(canvas.getByRole('button', { name: 'First to: one less' }));
    await expect(args.stepped).toHaveBeenLastCalledWith(2);
  },
};
export const Typing: Story = {
  play: async ({ args, canvas }) => {
    const field = canvas.getByRole('spinbutton', { name: 'First to' });
    await userEvent.clear(field);
    await userEvent.type(field, '500');
    await userEvent.tab();
    await expect(args.stepped).toHaveBeenLastCalledWith(100);
    await userEvent.clear(field);
    await userEvent.tab();
    await expect(field).toHaveValue(3);
    await expect(args.stepped).toHaveBeenCalledOnce();
  },
};
export const EscapeDropsTheNumber: Story = {
  play: async ({ args, canvas }) => {
    const field = canvas.getByRole('spinbutton', { name: 'First to' });
    await userEvent.type(field, '7{Escape}');
    await userEvent.tab();
    await expect(field).toHaveValue(3);
    await expect(args.stepped).not.toHaveBeenCalled();
  },
};
export const AtTheLeast: Story = {
  args: { value: 1 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'First to: one less' })).toBeDisabled();
  },
};
export const AtTheMost: Story = {
  args: { value: 100 },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'First to: one more' })).toBeDisabled();
  },
};
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = {
  args: { pending: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('spinbutton')).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('button', { name: 'First to: one more' })).toBeDisabled();
  },
};
