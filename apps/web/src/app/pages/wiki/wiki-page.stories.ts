import type { Meta, StoryObj } from '@storybook/angular-vite';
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
// Values from the live settings
export const WithSettings: Story = { args: { page: 'highscore' }, decorators: [app] };
// A quote
export const WithQuote: Story = { args: { page: 'clearing' }, decorators: [app] };
// Tables and code
export const WithTables: Story = { args: { page: 'messiness' }, decorators: [app] };
export const Glossary: Story = { args: { page: 'glossary' }, decorators: [app] };
export const NoSuchPage: Story = { args: { page: 'nowhere' }, decorators: [app] };
// The live values (here the bubbles to win) can't load: they show as "…"
export const WithoutSettings: Story = {
  args: { page: 'sprint' },
  decorators: [
    storyApp({
      session: null,
      api: { 'GET game-settings/sprint/standard': new ApiError(503, 'Unavailable') },
    }),
  ],
};
