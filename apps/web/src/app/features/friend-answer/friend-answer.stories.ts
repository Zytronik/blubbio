import type { Meta, StoryObj } from '@storybook/angular-vite';
import { FRIENDS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { FriendAnswer } from './friend-answer';

const meta: Meta<FriendAnswer> = {
  title: 'Features/Friend answer',
  component: FriendAnswer,
  decorators: [storyApp({ api: { 'GET friends': FRIENDS } })],
};
export default meta;

type Story = StoryObj<FriendAnswer>;

export const TheyAsked: Story = { args: { username: 'popcorn' } };
export const AnsweredAlready: Story = { args: { username: 'simitomorrow' } };
