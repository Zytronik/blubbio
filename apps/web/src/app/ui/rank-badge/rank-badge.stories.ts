import type { Meta, StoryObj } from '@storybook/angular-vite';
import { RankBadge } from './rank-badge';

const meta: Meta<RankBadge> = {
  title: 'UI/Rank badge',
  component: RankBadge,
};
export default meta;

type Story = StoryObj<RankBadge>;

export const Small: Story = { args: { rank: 'b_plus', size: 'sm' } };
export const Medium: Story = { args: { rank: 'a_minus', size: 'md' } };
export const Large: Story = { args: { rank: 's_minus', size: 'lg' } };
export const Inline: Story = { args: { rank: 's_plus', size: 'inline' } };
export const Lowest: Story = { args: { rank: 'e_minus', size: 'lg' } };
export const Highest: Story = { args: { rank: 'p_plus', size: 'lg' } };
