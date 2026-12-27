import type { Meta, StoryObj } from '@storybook/angular-vite';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { FormButton } from './form-button';

type Args = FormButton & { label: string };

const meta: Meta<Args> = {
  title: 'UI/Form button',
  component: FormButton,
  args: {
    label: 'Log in',
    pending: false,
    disabled: false,
    tone: 'primary',
    size: 'md',
    block: false,
  },
  argTypes: {
    tone: {
      control: 'inline-radio',
      options: ['primary', 'secondary', 'ghost'],
    },
    size: { control: 'inline-radio', options: ['md', 'sm', 'round'] },
  },
  render: (args) => ({
    props: args,
    template: `
      <button type="button" appButton [pending]="pending" [disabled]="disabled" [tone]="tone" [size]="size" [block]="block">
        {{ label }}
      </button>
    `,
  }),
};
export default meta;

type Story = StoryObj<Args>;

export const Primary: Story = {};
export const Secondary: Story = { args: { tone: 'secondary', label: 'Play as guest' } };
export const Ghost: Story = { args: { tone: 'ghost', label: 'Back' } };
export const Small: Story = { args: { size: 'sm', label: 'Log out' } };
export const Round: Story = { args: { tone: 'secondary', size: 'round', label: '+' } };
export const Block: Story = { args: { block: true } };
export const Pending: Story = { args: { pending: true } };
export const Disabled: Story = { args: { disabled: true } };
export const InTheGalaxy: Story = {
  render: () => ({
    template: inBothGalaxyLooks(`
      <button type="button" appButton>Primary</button>
      <button type="button" appButton [pending]="true">Pending</button>
      <button type="button" appButton [disabled]="true">Disabled</button>
      <button type="button" appButton tone="secondary">Secondary</button>
      <button type="button" appButton tone="secondary" [pending]="true">Pending</button>
      <button type="button" appButton tone="secondary" [disabled]="true">Disabled</button>
      <button type="button" appButton tone="secondary" size="sm">Small</button>
      <button type="button" appButton tone="secondary" size="round">+</button>
      <button type="button" appButton tone="secondary" size="round" [disabled]="true">+</button>
      <button type="button" appButton tone="ghost" size="sm">Ghost</button>
    `),
  }),
};
