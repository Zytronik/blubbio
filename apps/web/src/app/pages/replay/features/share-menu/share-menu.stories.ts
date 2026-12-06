import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../../../stories/story-app';
import { ShareMenu } from './share-menu';

const meta: Meta<ShareMenu> = {
  title: 'Pages/Replay/Features/Share menu',
  component: ShareMenu,
  decorators: [storyApp()],
  args: {
    gameId: 'game-1',
    round: null,
    seat: null,
    t: 42_000,
    title: 'Zytronik playing Sprint on blubb.io',
    open: false,
  },
  render: (args) => ({
    props: args,
    template: `<div style="display: flex; justify-content: flex-end; min-height: 320px">
      <app-share-menu [gameId]="gameId" [round]="round" [seat]="seat" [t]="t" [title]="title" [(open)]="open" />
    </div>`,
  }),
};
export default meta;

type Story = StoryObj<ShareMenu>;

export const Closed: Story = {};
export const Open: Story = { args: { open: true } };
// A match's round 3, watched from the second player's side
export const MatchRound: Story = { args: { open: true, round: 3, seat: 1 } };
