import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { PagePlaceholder } from './page-placeholder';

const meta: Meta<PagePlaceholder> = {
  title: 'Components/Page placeholder',
  component: PagePlaceholder,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { title: 'Highscore', mode: 'highscore', links: [] },
  render: (args) => ({
    props: args,
    template: `<app-page-placeholder [title]="title" [mode]="mode" [links]="links" />`,
  }),
};
export default meta;

type Story = StoryObj<PagePlaceholder>;

export const WithoutLinks: Story = {};
export const WithLinks: Story = {
  args: {
    title: 'Singleplayer',
    mode: 'singleplayer',
    links: [
      { label: 'Sprint', path: '/solo/sprint' },
      { label: 'Highscore', path: '/solo/highscore' },
      { label: 'Back', path: '/', back: true },
    ],
  },
};
export const WithWikiHints: Story = {
  args: {
    title: 'Singleplayer',
    mode: 'singleplayer',
    links: [
      { label: 'Sprint', path: '/solo/sprint', wiki: 'sprint' },
      { label: 'Survival', path: '/solo/survival', wiki: 'survival' },
      { label: 'Back', path: '/', back: true },
    ],
  },
};
