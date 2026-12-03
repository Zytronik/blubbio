import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { SoloMenu } from './solo-menu';

const meta: Meta<SoloMenu> = {
  title: 'Pages/Solo menu',
  component: SoloMenu,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<SoloMenu>;

export const Menu: Story = {};
