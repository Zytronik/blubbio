import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import { MenuScreen } from './menu-screen';

const meta: Meta<MenuScreen> = {
  title: 'Features/Menu screen',
  component: MenuScreen,
  decorators: [storyApp({ session: null })],
  parameters: { layout: 'fullscreen' },
  args: { title: 'blubb.io', mode: 'menu', links: [] },
  render: (args) => ({
    props: args,
    template: `<app-menu-screen [title]="title" [mode]="mode" [links]="links" />`,
  }),
};
export default meta;

type Story = StoryObj<MenuScreen>;

export const WithoutLinks: Story = {};
export const WithTexts: Story = {
  args: {
    links: [
      {
        label: 'Multiplayer',
        path: '/multi',
        text: 'Ranked matches, and rooms to play with friends.',
      },
      { label: 'Singleplayer', path: '/solo', text: 'Sprint, Highscore and Survival on your own.' },
      { label: 'Patch notes', path: '/patch-notes' },
    ],
  },
};
// The wiki's short form of each mode, with its live settings
export const FromTheWiki: Story = {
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
