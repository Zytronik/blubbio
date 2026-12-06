import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { MultiMenuPage } from './multi-menu-page';

const meta: Meta<MultiMenuPage> = {
  title: 'Pages/Multi menu/Page',
  component: MultiMenuPage,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<MultiMenuPage>;

export const Menu: Story = {};
