import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { storyApp } from '../../../../../stories/story-app';
import { GarbageControls } from './garbage-controls';

const ROW = { cells: [0, 1, 2], groupSizes: [1, 1, 1], landsAt: 4200 };

const meta: Meta<GarbageControls> = {
  title: 'Pages/Devtools/Features/Garbage controls',
  component: GarbageControls,
  decorators: [storyApp({ session: 'admin' })],
  args: { incoming: [ROW, ROW], edit: fn() },
};
export default meta;

type Story = StoryObj<GarbageControls>;

export const Coming: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '+5 rows' }));
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'garbage', rows: 5 });
  },
};
export const NoneComing: Story = { args: { incoming: [] } };
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { pending: 'garbage' } };
