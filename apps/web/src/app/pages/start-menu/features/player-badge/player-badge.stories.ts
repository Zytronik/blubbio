import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import { css } from 'styled-system/css';
import { NOTICES, PROFILE, STANDING, UNRANKED_STANDING } from '../../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { wait } from '../../../../core/time/timers';
import { PlayerBadge } from './player-badge';

const RANKED = { ...PROFILE, ranked: STANDING };

const meta: Meta<PlayerBadge> = {
  title: 'Pages/Start menu/Features/Player badge',
  component: PlayerBadge,
  render: () => ({
    props: { space: css({ bg: 'bg.canvas', p: '32' }) },
    template: `<div data-galaxy [class]="space"><app-player-badge /></div>`,
  }),
};
export default meta;

type Story = StoryObj<PlayerBadge>;

export const Ranked: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': RANKED } })],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(new RegExp(String(STANDING.rating)));
    await expect(canvas.getByRole('link', { name: 'Notifications' })).toBeInTheDocument();
    const profile = canvas.getByRole('link', { name: 'Your profile' });
    await expect(profile).toHaveAttribute('href', expect.stringMatching(/\/u\/Zytronik$/));
    const picture = canvasElement.querySelector('app-avatar')?.getBoundingClientRect();
    const { x, y } = picture ?? new DOMRect();
    await expect(document.elementFromPoint(x + 20, y + 20)).toBe(profile);
    await userEvent.hover(profile);
    await wait(400);
    await expect(canvas.queryByText(/Joined/)).toBeNull();
  },
};
export const Unranked: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': { ...PROFILE, ranked: UNRANKED_STANDING } } }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('Unranked');
  },
};
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET profiles/Zytronik': RANKED } })],
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest' })],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'make an account' });
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};
export const UnreadNotifications: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': RANKED, 'GET notifications': NOTICES } }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Notifications (1)' });
  },
};
export const NotificationsNotLoaded: Story = {
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik': RANKED,
        'GET notifications': new ApiError(503, 'Back soon.'),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: "Notifications (couldn't load)" });
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': PENDING } })],
  play: async ({ canvas }) => {
    await canvas.findByText('Loading your rank');
  },
};

let tries = 0;

export const NotLoaded: Story = {
  beforeEach: () => {
    tries = 0;
  },
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik': (): unknown =>
          tries++ === 0 ? new ApiError(503, 'Back soon.') : RANKED,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText(new RegExp(String(STANDING.rating)));
  },
};
