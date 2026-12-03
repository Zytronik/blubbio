import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FormButton } from './form-button';

type Args = FormButton & { label: string };

const meta: Meta<Args> = {
  title: 'Components/Button',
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
    tone: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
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
export const Block: Story = { args: { block: true } };
export const Pending: Story = { args: { pending: true } };
export const Disabled: Story = { args: { disabled: true } };
