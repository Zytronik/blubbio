import { RANKS } from '@blubbio/shared';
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

const everyRank: Story['render'] = ({ ahead, part }) => ({
  props: {
    ahead: ahead ?? false,
    part: part ?? 'both',
    ranks: RANKS,
    space: css({ display: 'flex', flexWrap: 'wrap', gap: '48', p: 'section', bg: 'bg.canvas' }),
    place: css({ w: '48', h: '48' }),
  },
  template: `
    <div data-galaxy [class]="space">
      @for (rank of ranks; track rank.id) {
        <div [class]="place">
          <app-rank-badge size="full" [rank]="rank.id" [ahead]="ahead" [part]="part" />
        </div>
      }
    </div>
  `,
});

function middleOf({ left, right, top, bottom }: DOMRect): [number, number] {
  return [(left + right) / 2, (top + bottom) / 2];
}

function paintedBox(letter: SVGSVGElement): DOMRect {
  const line = letter.querySelector<SVGPathElement>(':scope > path')!;
  const { x, y, width, height } = line.getBBox();
  const half = Number(line.getAttribute('stroke-width')) / 2;
  const bubble = letter.querySelector<SVGCircleElement>(':scope > circle')!.getBBox();
  const left = Math.min(x - half, bubble.x);
  const top = Math.min(y - half, bubble.y);
  const right = Math.max(x + width + half, bubble.x + bubble.width);
  const bottom = Math.max(y + height + half, bubble.y + bubble.height);
  return new DOMRect(left, top, right - left, bottom - top);
}

function lookOf(shape: Element): string {
  const { fill, stroke } = getComputedStyle(shape);
  return `${fill} ${stroke}`;
}

export const EveryRank: Story = {
  render: everyRank,
  play: async ({ canvasElement }) => {
    const badges = [...canvasElement.querySelectorAll('app-rank-badge')];
    await expect(badges).toHaveLength(RANKS.length);
    for (const badge of badges) {
      const letter = badge.querySelector('svg')!;
      const planet = letter.querySelector('image')!;
      const picture = await fetch(planet.href.baseVal);
      await expect(picture.headers.get('content-type')).toContain('image/svg');
      const [x, y] = middleOf(letter.getBoundingClientRect());
      const [planetX, planetY] = middleOf(planet.getBoundingClientRect());
      await expect(Math.hypot(x - planetX, y - planetY)).toBeLessThan(0.1);
      const [offX, offY] = middleOf(paintedBox(letter));
      await expect(Math.hypot(offX, offY)).toBeLessThan(0.2);
    }
    const letters = badges.map((badge) =>
      [...badge.querySelectorAll('svg > :not(image)')].map(lookOf).join(),
    );
    await expect(new Set(letters).size).toBe(1);
  },
};
export const Ahead: Story = { args: { ahead: true }, render: everyRank };
export const PlanetOnly: Story = { args: { part: 'planet' }, render: everyRank };
export const LetterOnly: Story = { args: { part: 'letter' }, render: everyRank };
export const Small: Story = {
  args: { rank: 'b_plus', size: 'sm' },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('capital Beta')).toBeInTheDocument();
  },
};
export const Large: Story = { args: { rank: 's_minus', size: 'lg' } };
export const InASentence: Story = {
  render: () => ({ template: `Up to <app-rank-badge size="inline" rank="b_plus" /> today` }),
};
