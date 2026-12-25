import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../../../stories/story-app';
import { MenuScreen } from './menu-screen';

const meta: Meta<MenuScreen> = {
  title: 'Pages/Multi menu/Features/Menu screen',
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
