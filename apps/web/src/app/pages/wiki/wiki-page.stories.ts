import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { WikiPage } from './wiki-page';

const meta: Meta<WikiPage> = {
  title: 'Pages/Wiki/Page',
  component: WikiPage,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { page: 'rainbow-meter' },
  render: (args) => ({
    props: args,
    template: `<app-wiki-page [page]="page" />`,
  }),
};
export default meta;

type Story = StoryObj<WikiPage>;

export const Page: Story = {};
// A quote
export const WithQuote: Story = { args: { page: 'clearing' } };
// Tables and code
export const WithTables: Story = { args: { page: 'messiness' } };
export const Glossary: Story = { args: { page: 'glossary' } };
export const NoSuchPage: Story = { args: { page: 'nowhere' } };
