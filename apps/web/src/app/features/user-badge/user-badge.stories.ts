import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { NOTICES, PROFILE } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { ActiveGameService } from '../../core/game/active-game.service';
import { UserBadge } from './user-badge';

const meta: Meta<UserBadge> = {
  title: 'Features/User badge',
  component: UserBadge,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<UserBadge>;

export const Registered: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET profiles/Zytronik': PROFILE } })],
};
export const UnreadNotifications: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': PROFILE, 'GET notifications': NOTICES } }),
  ],
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByRole('link', { name: 'Notifications (1)' }),
    ).toBeInTheDocument();
  },
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET profiles/Zytronik': PROFILE } })],
};
export const WhilePlaying: Story = {
  decorators: [
    storyApp({
      api: { 'GET profiles/Zytronik': PROFILE },
      init: (): void => inject(ActiveGameService).start('sprint'),
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('Zytronik');
    await expect(canvas.queryByRole('link', { name: 'Notifications' })).toBeNull();
  },
};
