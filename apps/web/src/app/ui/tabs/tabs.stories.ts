import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { Tabs } from './tabs';

const meta: Meta<Tabs> = {
  title: 'UI/Tabs',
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
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { selected: 'handling', pending: true } };
export const InTheGalaxy: Story = {
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`
      <app-tabs [label]="label" [tabs]="tabs" selected="controls" />
      <app-tabs [label]="label" [tabs]="tabs" selected="controls" [pending]="true" />
      <app-tabs [label]="label" [tabs]="tabs" selected="controls" [disabled]="true" />
    `),
  }),
};
