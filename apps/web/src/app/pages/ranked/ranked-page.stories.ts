import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { RankedPage } from './ranked-page';

const meta: Meta<RankedPage> = {
  title: 'Pages/Ranked',
  component: RankedPage,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<RankedPage>;

export const NotBuiltYet: Story = {};
