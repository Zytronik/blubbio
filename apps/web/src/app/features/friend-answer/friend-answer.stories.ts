import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import { FRIENDS } from '../../../stories/sample-data';
import { PENDING, storyApp } from '../../../stories/story-app';
import { FriendAnswer } from './friend-answer';

const meta: Meta<FriendAnswer> = {
  title: 'Features/Friend answer',
  component: FriendAnswer,
  decorators: [
    storyApp({
      api: {
        'GET friends': FRIENDS,
        'POST friends': PENDING,
        'DELETE friends/popcorn': PENDING,
      },
    }),
  ],
};
export default meta;

type Story = StoryObj<FriendAnswer>;

export const TheyAsked: Story = { args: { username: 'popcorn' } };
export const AnsweredAlready: Story = { args: { username: 'simitomorrow' } };
export const Accepting: Story = {
  args: { username: 'popcorn' },
  play: async ({ canvas }) => {
    const accept = await canvas.findByRole('button', { name: 'Accept request' });
    const decline = canvas.getByRole('button', { name: 'Decline' });
    await userEvent.click(accept);
    await expect(accept).toHaveAttribute('aria-busy', 'true');
    await expect(decline).toBeDisabled();
    await expect(decline).not.toHaveAttribute('aria-busy');
  },
};
export const Declining: Story = {
  args: { username: 'popcorn' },
  play: async ({ canvas }) => {
    const accept = await canvas.findByRole('button', { name: 'Accept request' });
    const decline = canvas.getByRole('button', { name: 'Decline' });
    await userEvent.click(decline);
    await expect(decline).toHaveAttribute('aria-busy', 'true');
    await expect(accept).toBeDisabled();
    await expect(accept).not.toHaveAttribute('aria-busy');
  },
};
