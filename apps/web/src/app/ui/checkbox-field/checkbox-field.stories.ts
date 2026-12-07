import type { Meta, StoryObj } from '@storybook/angular-vite';
import { CheckboxField } from './checkbox-field';

const meta: Meta<CheckboxField> = {
  title: 'UI/Checkbox field',
  component: CheckboxField,
  args: {
    label: 'Private room',
    hint: 'Not listed: players join with the invite link.',
    checked: false,
    disabled: false,
  },
};
export default meta;

type Story = StoryObj<CheckboxField>;

export const Unchecked: Story = {};
export const Checked: Story = { args: { checked: true } };
export const Disabled: Story = { args: { checked: true, disabled: true } };
export const Inline: Story = { args: { checked: true, inline: true } };
export const Pending: Story = { args: { checked: true, pending: true } };
