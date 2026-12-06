import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { WikiIndexPage } from './wiki-index-page';

const meta: Meta<WikiIndexPage> = {
  title: 'Pages/Wiki',
  component: WikiIndexPage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<WikiIndexPage>;

export const Index: Story = {};
