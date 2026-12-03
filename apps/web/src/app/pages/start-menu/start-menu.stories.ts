import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { StartMenu } from './start-menu';

const meta: Meta<StartMenu> = {
  title: 'Pages/Start menu',
  component: StartMenu,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<StartMenu>;

export const Menu: Story = {};
