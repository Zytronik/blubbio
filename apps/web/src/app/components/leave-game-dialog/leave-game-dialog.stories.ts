import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { storyApp } from '../../../stories/story-app';
import type { GameMode } from '@blubbio/shared';
import { ActiveGameService } from '../../core/game/active-game.service';
import { LeaveGameDialog } from './leave-game-dialog';

const meta: Meta<LeaveGameDialog> = {
  title: 'Components/LeaveGameDialog',
  component: LeaveGameDialog,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<LeaveGameDialog>;

function asking(game: GameMode): Story {
  return {
    decorators: [
      storyApp({
        session: 'user',
        init: (): void => {
          const activeGame = inject(ActiveGameService);
          activeGame.start(game);
          void activeGame.confirmLeave();
        },
      }),
    ],
  };
}

export const Sprint: Story = asking('sprint');
export const Versus: Story = asking('versus');
export const Closed: Story = { decorators: [storyApp({ session: 'user' })] };
