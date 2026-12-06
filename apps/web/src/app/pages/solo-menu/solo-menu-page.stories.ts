import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { SoloMenuPage } from './solo-menu-page';

const meta: Meta<SoloMenuPage> = {
  title: 'Pages/Solo menu/Page',
  component: SoloMenuPage,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<SoloMenuPage>;

export const Menu: Story = {};
