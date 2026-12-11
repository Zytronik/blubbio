import type { Meta, StoryObj } from '@storybook/angular-vite';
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
  args: { board, colors: COLORS },
};
export default meta;

type Story = StoryObj<BoardInspector>;

export const Playing: Story = {};
export const Pending: Story = { args: { pending: true } };
export const Disabled: Story = { args: { disabled: true } };
export const Ended: Story = {
  args: { board: board && { ...board, state: { ...board.state, status: 'lost', endedAt: 1200 } } },
};
