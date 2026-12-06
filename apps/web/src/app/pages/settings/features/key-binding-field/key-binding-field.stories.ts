import type { Meta, StoryObj } from '@storybook/angular-vite';
import { KeyBindingField } from './key-binding-field';

const meta: Meta<KeyBindingField> = {
  title: 'Pages/Settings/Features/Key binding field',
  component: KeyBindingField,
  args: {
    label: 'Shoot',
    hint: 'Fires the current bubble.',
    keys: ['Space'],
    defaultKeys: ['Space'],
  },
};
export default meta;

type Story = StoryObj<KeyBindingField>;

export const AtDefault: Story = {};
export const AllSlots: Story = { args: { keys: ['Space', 'KeyJ', 'Numpad0'] } };
export const Unbound: Story = { args: { keys: [] } };
