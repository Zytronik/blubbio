import type { Meta, StoryObj } from '@storybook/angular-vite';
import { button } from 'styled-system/recipes';

interface ButtonArgs {
  tone: 'primary' | 'secondary' | 'ghost';
  size: 'md' | 'sm';
  label: string;
  disabled: boolean;
}

/** The `button` recipe (`theme/recipes/button.ts`) on a plain `<button>`. */
const meta: Meta<ButtonArgs> = {
  title: 'Foundations/Button',
  args: { tone: 'primary', size: 'md', label: 'Play', disabled: false },
  argTypes: {
    tone: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost'] },
    size: { control: 'inline-radio', options: ['md', 'sm'] },
  },
  render: (args) => ({
    props: { ...args, className: button({ tone: args.tone, size: args.size }) },
    template: `<button type="button" [class]="className" [disabled]="disabled">{{ label }}</button>`,
  }),
};

export default meta;
type Story = StoryObj<ButtonArgs>;

export const Primary: Story = {};

export const Secondary: Story = { args: { tone: 'secondary', label: 'Settings' } };

export const Ghost: Story = { args: { tone: 'ghost', label: 'Back' } };

export const Small: Story = { args: { size: 'sm', label: 'Join' } };

export const Disabled: Story = { args: { disabled: true, label: 'Queue full' } };
