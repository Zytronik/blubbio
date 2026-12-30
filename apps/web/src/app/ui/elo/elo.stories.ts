import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { inBothGalaxyLooks, ON_A_PHONE } from '../../../stories/galaxy';
import { STANDING, UNRANKED_STANDING } from '../../../stories/sample-data';
import { Elo } from './elo';

const meta: Meta<Elo> = {
  title: 'UI/Elo',
  component: Elo,
  args: { of: STANDING, look: 'inline' },
  render: (args) => ({
    props: args,
    template: inBothGalaxyLooks(`<app-elo [of]="of" [look]="look" />`),
  }),
};
export default meta;

type Story = StoryObj<Elo>;

export const Inline: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent(`${STANDING.rating} ±${STANDING.deviation}`);
  },
};
export const Headline: Story = { args: { look: 'headline' } };
export const SmallDeviation: Story = { args: { look: 'small' } };
export const InARow: Story = { args: { look: 'row' } };
export const InARowOnAPhone: Story = { args: { look: 'row' }, globals: ON_A_PHONE };
export const Unsure: Story = { args: { of: UNRANKED_STANDING } };
