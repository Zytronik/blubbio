import type { Meta, StoryObj } from '@storybook/angular-vite';
import { WIKI_SETTINGS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { WikiIndexPage } from './wiki-index-page';

const meta: Meta<WikiIndexPage> = {
  title: 'Pages/Wiki index/Page',
  component: WikiIndexPage,
  decorators: [storyApp({ session: null, api: WIKI_SETTINGS })],
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<WikiIndexPage>;

export const Index: Story = {};
