import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { WelcomePage } from './welcome-page';

const meta: Meta<WelcomePage> = {
  title: 'Pages/Welcome/Page',
  component: WelcomePage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<WelcomePage>;

export const EnterUsername: Story = {};
