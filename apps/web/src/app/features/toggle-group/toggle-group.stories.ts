import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { ToggleGroup } from './toggle-group';

const meta: Meta<ToggleGroup<string>> = {
  title: 'Features/Toggle group',
  component: ToggleGroup,
  args: { labelledBy: 'toggles' },
};
export default meta;
type Story = StoryObj<ToggleGroup<string>>;

export const NoneOn: Story = {
  args: {
    options: [
      { id: 'a', label: 'One', on: false, disabled: false },
      { id: 'b', label: 'Two', on: false, disabled: false },
    ],
  },
};

export const OneOn: Story = {
  args: {
    options: [
      { id: 'a', label: 'One', on: true, disabled: false },
      { id: 'b', label: 'Two', on: false, disabled: false },
    ],
  },
};

export const OneDisabled: Story = {
  args: {
    options: [
      { id: 'a', label: 'One', on: true, disabled: false },
      { id: 'b', label: 'Two', on: false, disabled: true },
    ],
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
    options: [
      { id: 'a', label: 'One', on: true, disabled: false },
      { id: 'b', label: 'Two', on: false, disabled: false },
    ],
  },
};

export const Pending: Story = {
  args: {
    pending: 'b',
    options: [
      { id: 'a', label: 'One', on: true, disabled: false },
      { id: 'b', label: 'Two', on: false, disabled: false },
    ],
  },
};
export const InTheGalaxy: Story = {
  args: {
    options: [
      { id: 'a', label: 'On', on: true, disabled: false },
      { id: 'b', label: 'Off', on: false, disabled: false },
      { id: 'c', label: 'Disabled', on: false, disabled: true },
    ],
  },
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`<app-toggle-group labelledBy="toggles" [options]="options" />`),
  }),
};
