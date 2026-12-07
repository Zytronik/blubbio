import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { StartMenuPage } from './start-menu-page';

const meta: Meta<StartMenuPage> = {
  title: 'Pages/Start menu/Page',
  component: StartMenuPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<StartMenuPage>;

export const Menu: Story = { decorators: [storyApp()] };
export const Admin: Story = { decorators: [storyApp({ session: 'admin' })] };
