import type { Meta, StoryObj } from '@storybook/angular-vite';
import { CheckboxField } from './checkbox-field';

const meta: Meta<CheckboxField> = {
  title: 'Components/Checkbox field',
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
