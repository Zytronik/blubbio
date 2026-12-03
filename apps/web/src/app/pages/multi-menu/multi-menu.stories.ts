import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { MultiMenu } from './multi-menu';

const meta: Meta<MultiMenu> = {
  title: 'Pages/Multi menu',
  component: MultiMenu,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<MultiMenu>;

export const Menu: Story = {};
