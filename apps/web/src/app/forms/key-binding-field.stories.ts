import type { Meta, StoryObj } from '@storybook/angular-vite';
import { KeyBindingField } from './key-binding-field';

const meta: Meta<KeyBindingField> = {
  title: 'Forms/Key binding',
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

/** Reset is disabled at the default. Click a slot to see it wait for a key. */
export const AtDefault: Story = {};
export const AllSlots: Story = { args: { keys: ['Space', 'KeyJ', 'Numpad0'] } };
export const Unbound: Story = { args: { keys: [] } };
