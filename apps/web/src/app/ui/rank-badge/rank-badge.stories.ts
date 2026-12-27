import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { RankBadge } from './rank-badge';

const meta: Meta<RankBadge> = {
  title: 'UI/Rank badge',
  component: RankBadge,
};
export default meta;

type Story = StoryObj<RankBadge>;

export const Small: Story = {
  args: { rank: 'b_plus', size: 'sm' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('capital Beta')).toBeInTheDocument();
  },
};
export const Large: Story = { args: { rank: 's_minus', size: 'lg' } };
export const Inline: Story = { args: { rank: 's_plus', size: 'inline' } };
export const InASentence: Story = {
  render: () => ({ template: `Up to <app-rank-badge size="inline" rank="b_plus" /> today` }),
};
export const Full: Story = {
  render: () => ({
    props: { space: css({ w: 'control', h: 'control' }) },
    template: `<div [class]="space"><app-rank-badge size="full" rank="w_minus" /></div>`,
  }),
};
export const OnItsColor: Story = { args: { rank: 'b_plus', size: 'lg', onItsColor: true } };
export const Lowest: Story = { args: { rank: 'e_minus', size: 'lg' } };
export const Highest: Story = { args: { rank: 'p_plus', size: 'lg' } };
