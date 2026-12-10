import type { Meta, StoryObj } from '@storybook/angular-vite';
import { VoteButton } from './vote-button';

const meta: Meta<VoteButton> = {
  title: 'Pages/Roadmap/UI/Vote button',
  component: VoteButton,
  args: { votes: 12, voted: false, title: 'Spectator chat', disabled: false, pending: false },
};
export default meta;

type Story = StoryObj<VoteButton>;

export const NotVoted: Story = {};
export const Voted: Story = { args: { voted: true, votes: 13 } };
export const Disabled: Story = { args: { disabled: true } };
export const Pending: Story = { args: { pending: true } };
