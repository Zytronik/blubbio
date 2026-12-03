import type { Meta, StoryObj } from '@storybook/angular-vite';
import { Tabs } from './tabs';

const meta: Meta<Tabs> = {
  title: 'Components/Tabs',
  component: Tabs,
  args: {
    label: 'Settings',
    tabs: [
      { id: 'controls', label: 'Controls' },
      { id: 'handling', label: 'Handling' },
      { id: 'audio', label: 'Audio' },
    ],
    selected: 'controls',
  },
};
export default meta;

type Story = StoryObj<Tabs>;

export const FirstSelected: Story = {};
export const OtherSelected: Story = { args: { selected: 'audio' } };
