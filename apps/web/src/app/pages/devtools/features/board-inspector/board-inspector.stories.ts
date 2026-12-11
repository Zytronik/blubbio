import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, fn, userEvent, within } from 'storybook/test';
import { DEFAULT_SETTINGS, heptagonColors } from '@blubbio/shared';
import { DEVTOOLS_MATCH } from '../../../../../stories/sample-data';
import { storyApp } from '../../../../../stories/story-app';
import { BoardInspector } from './board-inspector';

const COLORS = heptagonColors({ ...DEFAULT_SETTINGS.bubbles, own: true });
const [board] = DEVTOOLS_MATCH.boards;

const meta: Meta<BoardInspector> = {
  title: 'Pages/Devtools/Features/Board inspector',
  component: BoardInspector,
  decorators: [storyApp({ session: 'admin' })],
  args: { board, colors: COLORS, edit: fn() },
};
export default meta;

type Story = StoryObj<BoardInspector>;

export const Playing: Story = {};
export const Pending: Story = { args: { pending: 'combo' } };
export const Disabled: Story = { args: { disabled: true } };
export const Ended: Story = {
  args: { board: board && { ...board, state: { ...board.state, status: 'lost', endedAt: 1200 } } },
};

export const Editing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', { name: /^Next 1:/ }));
    await userEvent.click(canvas.getByRole('button', { name: /^Held:/ }));
    for (const [label, value] of [
      ['Rainbow', '4'],
      ['Combo', '3'],
      ['Level', '1'],
    ] as const) {
      const field = canvas.getByLabelText(label);
      await userEvent.type(field, value);
      await userEvent.click(
        within(field.closest('form') ?? canvasElement).getByRole('button', { name: 'Set' }),
      );
    }
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'queue', index: 0, color: 0 });
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'hold', color: 0 });
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'rainbow', value: 4 });
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'combo', value: 3 });
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'level', value: 0 });
    const brush = within(canvas.getByRole('group', { name: 'Brush' }));
    await userEvent.click(brush.getByRole('button', { name: 'empty' }));
    await expect(canvas.getByRole('button', { name: /^Next 1:/ })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: /^Current:/ })).toBeDisabled();
    await userEvent.click(canvas.getByRole('button', { name: /^Held:/ }));
    await expect(args.edit).toHaveBeenCalledWith({ kind: 'hold', color: null });
  },
};

export const Drawing: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const brush = within(canvas.getByRole('group', { name: 'Brush' }));
    await userEvent.click(brush.getByRole('button', { name: 'empty' }));
    const cells = within(canvas.getByRole('group', { name: 'Board' }));
    const row = within(cells.getByRole('group', { name: 'Row 1' }));
    const [first, second] = row.getAllByRole('button');
    if (!first || !second) throw new Error('A board row has bubbles');
    await fireEvent.pointerDown(first, { button: 0, buttons: 1 });
    await fireEvent.pointerEnter(second, { buttons: 1 });
    await fireEvent.pointerEnter(second, { buttons: 0 });
    await expect(args.edit).toHaveBeenCalledTimes(2);
    await expect(args.edit).toHaveBeenLastCalledWith({ kind: 'cell', row: 0, col: 1, color: null });
  },
};

export const RainbowBrush: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const brush = within(canvas.getByRole('group', { name: 'Brush' }));
    await userEvent.click(brush.getByRole('button', { name: 'rainbow' }));
    const cells = within(canvas.getByRole('group', { name: 'Board' })).getAllByRole('button');
    await expect(cells.every((cell) => cell.hasAttribute('disabled'))).toBe(true);
    await expect(canvas.getByRole('button', { name: /^Current:/ })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: /^Next 1:/ })).toBeDisabled();
  },
};
