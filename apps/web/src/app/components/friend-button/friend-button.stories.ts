import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FRIENDS } from '../../../stories/sample-data';
import { PENDING, storyApp } from '../../../stories/story-app';
import { FriendButton } from './friend-button';

const meta: Meta<FriendButton> = {
  title: 'Components/Friend button',
  component: FriendButton,
  decorators: [storyApp({ api: { 'GET friends': FRIENDS } })],
};
export default meta;

type Story = StoryObj<FriendButton>;

export const NotFriends: Story = { args: { username: 'stranger' } };
export const Friends: Story = { args: { username: 'simitomorrow' } };
export const TheyAsked: Story = { args: { username: 'popcorn' } };
export const YouAsked: Story = { args: { username: 'latecomer' } };
// Nothing until the friends have loaded
export const Loading: Story = {
  args: { username: 'stranger' },
  decorators: [storyApp({ api: { 'GET friends': PENDING } })],
};
