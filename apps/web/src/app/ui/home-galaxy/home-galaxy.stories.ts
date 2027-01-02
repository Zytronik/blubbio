import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import { css } from 'styled-system/css';
import { GALAXY_PAGE, ON_A_PHONE } from '../../../stories/galaxy';
import { HomeGalaxy } from './home-galaxy';

function middleOf(part: Element): number {
  const { left, width } = part.getBoundingClientRect();
  return left + width / 2;
}

const meta: Meta<HomeGalaxy> = {
  title: 'UI/Home galaxy',
  component: HomeGalaxy,
  parameters: GALAXY_PAGE,
  args: { named: true },
  render: (args) => ({
    props: {
      ...args,
      sky: css({
        display: 'grid',
        placeItems: 'center',
        minH: 'screen',
        overflow: 'hidden',
        bg: 'bg.canvas',
      }),
      home: css({ stageW: 260, stageH: 260, scale: { base: '0.4', _wide: '1' } }),
    },
    template: `
      <div data-galaxy [class]="sky">
        <div [class]="home"><app-home-galaxy [named]="named" /></div>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<HomeGalaxy>;

export const OnTheStartMenu: Story = {
  play: async ({ canvasElement }) => {
    const spiral = canvasElement.querySelector('img')!;
    await waitFor(() => expect(spiral.naturalWidth).toBeGreaterThan(0));
    await expect(spiral.getBoundingClientRect().width).toBeGreaterThan(innerWidth);
  },
};
export const OnTheWelcomePage: Story = {
  args: { named: false },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('text')).not.toBeVisible();
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  play: async ({ canvasElement }) => {
    const bubble = canvasElement.querySelector('svg')!;
    const disc = canvasElement.querySelector('img')!;
    await expect(Math.abs(middleOf(disc) - middleOf(bubble))).toBeLessThan(5);
  },
};
