import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, ON_A_PHONE } from '../../../../../stories/galaxy';
import { STANDING, TOP_STANDING, UNRANKED_STANDING } from '../../../../../stories/sample-data';
import { RankClimb } from './rank-climb';

const meta: Meta<RankClimb> = {
  title: 'Pages/Ranked/Features/Rank climb',
  component: RankClimb,
  parameters: GALAXY_PAGE,
  render: ({ standing }) => ({
    props: { standing, space: css({ pos: 'relative', minH: 'screen', bg: 'bg.canvas' }) },
    template: `<div data-galaxy [class]="space"><app-rank-climb [standing]="standing" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<RankClimb>;

export const HalfwayUp: Story = {
  args: { standing: STANDING },
  play: async ({ canvas }) => {
    const [here, ...others] = canvas
      .getAllByRole('listitem')
      .filter((rank) => rank.hasAttribute('aria-current'));
    await expect(others).toHaveLength(0);
    await expect(within(here!).getByText('capital Beta')).toBeInTheDocument();
  },
};
export const LowestRank: Story = {
  args: { standing: { ...STANDING, rank: 'e_minus', previous: null } },
};
export const HighestRank: Story = { args: { standing: TOP_STANDING } };
export const Unranked: Story = {
  args: { standing: UNRANKED_STANDING },
  play: async ({ canvas }) => {
    const ranks = canvas.getAllByRole('listitem');
    await expect(ranks).toHaveLength(16);
    await expect(ranks.some((rank) => rank.hasAttribute('aria-current'))).toBe(false);
  },
};
export const NotLoaded: Story = { args: { standing: null } };
export const OnAPhone: Story = { globals: ON_A_PHONE, args: { standing: STANDING } };
