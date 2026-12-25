import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import { FRIENDS } from '../../../stories/sample-data';
import { PENDING, storyApp } from '../../../stories/story-app';
import { FriendButton } from './friend-button';

const meta: Meta<FriendButton> = {
  title: 'Features/Friend button',
  component: FriendButton,
};
export default meta;

type Story = StoryObj<FriendButton>;

const loaded = [storyApp({ api: { 'GET friends': FRIENDS } })];

export const NotFriends: Story = { args: { username: 'stranger' }, decorators: loaded };
export const Friends: Story = { args: { username: 'simitomorrow' }, decorators: loaded };
export const TheyAsked: Story = { args: { username: 'popcorn' }, decorators: loaded };
export const YouAsked: Story = { args: { username: 'latecomer' }, decorators: loaded };
export const Loading: Story = {
  args: { username: 'stranger' },
  decorators: [storyApp({ api: { 'GET friends': PENDING } })],
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};
export const Pending: Story = {
  args: { username: 'popcorn' },
  decorators: [storyApp({ api: { 'GET friends': FRIENDS, 'POST friends': PENDING } })],
  play: async ({ canvas }) => {
    const accept = await canvas.findByRole('button', { name: 'Accept request' });
    await userEvent.click(accept);
    await expect(accept).toHaveAttribute('aria-busy', 'true');
  },
};
export const Disabled: Story = {
  args: { username: 'stranger', disabled: true },
  decorators: loaded,
};
