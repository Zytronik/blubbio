import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { WIKI_SETTINGS } from '../../../stories/sample-data';
import { ApiError, storyApp } from '../../../stories/story-app';
import { WikiPage } from './wiki-page';

const meta: Meta<WikiPage> = {
  title: 'Pages/Wiki/Page',
  component: WikiPage,
  parameters: { layout: 'fullscreen' },
  args: { page: 'rainbow-meter' },
  render: (args) => ({
    props: args,
    template: `<app-wiki-page [page]="page" />`,
  }),
};
export default meta;

type Story = StoryObj<WikiPage>;

const app = storyApp({ session: null, api: WIKI_SETTINGS });

export const Page: Story = { decorators: [app] };
export const WithSettings: Story = {
  args: { page: 'highscore' },
  decorators: [app],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'level' })).toHaveAttribute(
      'href',
      '/wiki/highscore#levels',
    );
  },
};
export const WithQuote: Story = { args: { page: 'clearing' }, decorators: [app] };
export const WithTables: Story = { args: { page: 'messiness' }, decorators: [app] };
export const Glossary: Story = { args: { page: 'glossary' }, decorators: [app] };
export const NoSuchPage: Story = { args: { page: 'nowhere' }, decorators: [app] };
export const WithoutSettings: Story = {
  args: { page: 'sprint' },
  decorators: [
    storyApp({
      session: null,
      api: { 'GET game-settings/sprint': new ApiError(503, 'Unavailable') },
    }),
  ],
};
