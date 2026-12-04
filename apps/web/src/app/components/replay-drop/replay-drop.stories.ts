import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { ReplayDrop } from './replay-drop';

const meta: Meta<ReplayDrop> = {
  title: 'Components/ReplayDrop',
  component: ReplayDrop,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<ReplayDrop>;

// Nothing shows until a file is dragged over the window.
export const Waiting: Story = {};
export const Dragging: Story = {
  play: () => {
    const files = new DataTransfer();
    files.items.add(new File(['BBR'], 'replay.bbr'));
    window.dispatchEvent(new DragEvent('dragenter', { dataTransfer: files }));
  },
};
