import type { Meta, StoryObj } from '@storybook/angular-vite';
import { USERNAME_MAX_LENGTH } from '@blubbio/shared';
import { expect, waitFor } from 'storybook/test';
import { onScreen } from '../../../../core/galaxy/galaxy';
import { css } from 'styled-system/css';
import { ON_A_PHONE } from '../../../../../stories/galaxy';
import { FRIENDS, PROFILE } from '../../../../../stories/sample-data';
import { NEW_PLAYER_STATS, PROFILE_STATS } from '../../../../../stories/sample-profile';
import { storyApp } from '../../../../../stories/story-app';
import { ProfileHead } from './profile-head';

const space = css({
  p: { base: 'gutter', _wide: 'section' },
  bg: 'bg.canvas',
  color: 'fg.default',
});

const meta: Meta<ProfileHead> = {
  title: 'Pages/Profile/Features/Profile head',
  component: ProfileHead,
  args: { username: 'Zytronik', profile: PROFILE, stats: PROFILE_STATS },
  decorators: [storyApp({ api: { 'GET friends': FRIENDS } })],
  render: (args) => ({
    props: { ...args, space },
    template: `<div data-galaxy [class]="space"><app-profile-head [username]="username" [profile]="profile" [stats]="stats" [arrivesFrom]="arrivesFrom" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<ProfileHead>;

export const Yourself: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Add friend' })).toBeNull();
    await expect(canvas.queryByText('Admin')).toBeNull();
  },
};
export const AnotherPlayer: Story = {
  args: { profile: { ...PROFILE, username: 'stranger' } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Add friend' })).toBeEnabled();
  },
};
export const Admin: Story = {
  args: { profile: { ...PROFILE, isAdmin: true } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Admin')).toBeInTheDocument();
  },
};
export const AdminOnAPhone: Story = { ...Admin, globals: ON_A_PHONE };
export const LongName: Story = {
  args: { profile: { ...PROFILE, username: 'W'.repeat(USERNAME_MAX_LENGTH), isAdmin: true } },
  play: async ({ canvas }) => {
    const text = document.createRange();
    text.selectNodeContents(canvas.getByRole('heading'));
    await expect(text.getBoundingClientRect().right).toBeLessThan(innerWidth);
  },
};
export const LongNameOnAPhone: Story = { ...LongName, globals: ON_A_PHONE };
export const NewPlayer: Story = {
  args: {
    profile: { ...PROFILE, username: 'simitomorrow', avatarUrl: null },
    stats: NEW_PLAYER_STATS,
  },
};
export const Loading: Story = { args: { profile: null, stats: null } };
export const ArrivingFromThePreview: Story = {
  args: {
    stats: null,
    arrivesFrom: new Map([
      ['picture', { x: 600, y: 400, size: 240, rotate: '0deg' }],
      ['name', { x: 300, y: 300, size: 200, rotate: '-3deg' }],
    ]),
  },
  play: async ({ canvas, canvasElement }) => {
    const name = canvas.getByRole('heading');
    const flight = name.getAnimations().filter((animation) => !(animation instanceof CSSAnimation));
    for (const animation of flight) animation.currentTime = 0;
    await expect(onScreen(name).x).toBeCloseTo(300, 0);
    await expect(onScreen(name).y).toBeCloseTo(300, 0);
    const picture = canvasElement.querySelector('app-avatar')!;
    await expect(onScreen(picture).x).toBeGreaterThan(300);
    await waitFor(() => expect(onScreen(picture).x).toBeLessThan(200), { timeout: 5000 });
  },
};
