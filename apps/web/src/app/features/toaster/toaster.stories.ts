import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { ROOM } from '../../../stories/sample-data';
import { serverSends, storyApp } from '../../../stories/story-app';
import { FriendAlerts } from '../../core/channel/friend-alerts';
import { ActiveGameService } from '../../core/game/active-game.service';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { ToastStore } from '../../core/toasts/toast.store';
import { Toaster } from './toaster';

const meta: Meta<Toaster> = {
  title: 'Features/Toaster',
  component: Toaster,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<Toaster>;

export const WithToasts: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => {
        const toasts = inject(ToastStore);
        toasts.success('Logged out.');
        toasts.error("Your settings couldn't be saved. Can't reach the server. Are you online?");
      },
    }),
  ],
};

let game: ActiveGameService | null = null;
let toasts: InstanceType<typeof ToastStore> | null = null;

function shown(): string[] | undefined {
  return toasts?.toasts().map(({ text }) => text);
}

export const FriendRequests: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(FriendAlerts);
        game = inject(ActiveGameService);
        toasts = inject(ToastStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const accepted = 'Cid accepted your friend request.';
    const requested = 'Ann and Ben want to be your friends. Answer in the Channel.';
    serverSends('friend:accepted', 'Cid');
    game?.start('sprint');
    for (const username of ['Ann', 'Ben', 'Ann']) serverSends('friend:requested', username);
    await canvas.findByText(accepted);
    await expect(shown()).toEqual([accepted]);
    game?.stop();
    await canvas.findByText(requested);
    serverSends('friend:requested', 'Ann');
    await expect(shown()).toEqual([accepted, requested]);
  },
};

export const NewHost: Story = {
  decorators: [
    storyApp({
      init: (): void => {
        inject(RoomsStore);
        toasts = inject(ToastStore);
      },
    }),
  ],
  play: async ({ canvas }) => {
    const theirs = { ...ROOM, hostId: 'guest-2' };
    serverSends('room:update', { ...theirs, ranked: true });
    serverSends('room:update', { ...ROOM, ranked: true });
    serverSends('room:update', theirs);
    await expect(shown()).toEqual([]);
    serverSends('room:update', ROOM);
    await canvas.findByText("You're the host now.");
  },
};
export const Empty: Story = { decorators: [storyApp({ session: null })] };
