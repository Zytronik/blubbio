import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { inBothGalaxyLooks } from '../../../stories/galaxy';
import { TryAgain } from './try-again';

const meta: Meta<TryAgain> = {
  title: 'UI/Try again',
  component: TryAgain,
  args: { pending: false, retry: fn() },
};
export default meta;

type Story = StoryObj<TryAgain>;

export const Ready: Story = {
  play: async ({ canvas, args }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await expect(args.retry).toHaveBeenCalledOnce();
  },
};
export const Pending: Story = {
  args: { pending: true },
  play: async ({ canvas, args }) => {
    const button = await canvas.findByRole('button', { name: 'try again' });
    await expect(button).toHaveAttribute('aria-busy', 'true');
    button.focus();
    await userEvent.keyboard('{Enter}');
    await expect(button).toHaveFocus();
    await expect(args.retry).not.toHaveBeenCalled();
  },
};
export const InTheGalaxy: Story = {
  render: () => ({
    template: inBothGalaxyLooks('<app-try-again /><app-try-again [pending]="true" />'),
  }),
};
