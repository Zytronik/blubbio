import { RANKS } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { RankStar } from './rank-star';

const meta: Meta<RankStar> = {
  title: 'Features/Rank star',
  component: RankStar,
  render: ({ reached }) => ({
    props: {
      reached,
      ranks: RANKS,
      space: css({ display: 'flex', flexWrap: 'wrap', gap: '16', p: 'section', bg: 'bg.canvas' }),
      star: css({ w: '48', h: '48' }),
    },
    template: `
      <div data-galaxy [class]="space">
        @for (rank of ranks; track rank.id) {
          <div [class]="star"><app-rank-star [rank]="rank.id" [reached]="reached" /></div>
        }
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<RankStar>;

function middleOf({ left, right, top, bottom }: DOMRect): [number, number] {
  return [(left + right) / 2, (top + bottom) / 2];
}

function paintedBox(letter: SVGSVGElement): DOMRect {
  const line = letter.querySelector('path')!;
  const { x, y, width, height } = line.getBBox();
  const half = Number(line.getAttribute('stroke-width')) / 2;
  const bubble = letter.querySelector('circle')!.getBBox();
  const left = Math.min(x - half, bubble.x);
  const top = Math.min(y - half, bubble.y);
  const right = Math.max(x + width + half, bubble.x + bubble.width);
  const bottom = Math.max(y + height + half, bubble.y + bubble.height);
  return new DOMRect(left, top, right - left, bottom - top);
}

export const Reached: Story = {
  args: { reached: true },
  play: async ({ canvasElement }) => {
    const stars = [...canvasElement.querySelectorAll('app-rank-star')];
    await expect(stars).toHaveLength(RANKS.length);
    for (const star of stars) {
      const letter = star.querySelector<SVGSVGElement>('app-rank-badge svg')!;
      const [x, y] = middleOf(letter.getBoundingClientRect());
      const [starX, starY] = middleOf(star.getBoundingClientRect());
      await expect(Math.hypot(x - starX, y - starY)).toBeLessThan(0.1);
      const [offX, offY] = middleOf(paintedBox(letter));
      await expect(Math.hypot(offX, offY)).toBeLessThan(0.2);
    }
  },
};
export const Ahead: Story = { args: { reached: false } };
