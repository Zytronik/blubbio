import { RANKS } from '@blubbio/shared';
import { WHOLE_STAGE, units } from '../../../../core/galaxy/stage';

interface Spot {
  x: number;
  y: number;
}

interface Path {
  viewBox: string;
  from: Spot;
  bend: Spot;
  to: Spot;
  swing: { first: number; growth: number };
  smallest: number;
  growth: number;
}

interface Point extends Spot {
  size: number;
}

const WIDE: Path = {
  viewBox: WHOLE_STAGE,
  from: { x: 100, y: 596 },
  bend: { x: 464, y: 590 },
  to: { x: 686, y: 262 },
  swing: { first: 20, growth: 2 },
  smallest: 38,
  growth: 1.1,
};
const NARROW: Path = {
  viewBox: '0 0 350 200',
  from: { x: 18, y: 142 },
  bend: { x: 210, y: 150 },
  to: { x: 318, y: 48 },
  swing: { first: 9, growth: 1.1 },
  smallest: 24,
  growth: 0.5,
};

const between = (a: Spot, b: Spot, share: number): Spot => ({
  x: a.x + (b.x - a.x) * share,
  y: a.y + (b.y - a.y) * share,
});

const pointsOf = ({ from, bend, to, swing, smallest, growth }: Path): readonly Point[] =>
  RANKS.map((_, index) => {
    const share = index / (RANKS.length - 1);
    const before = between(from, bend, share);
    const after = between(bend, to, share);
    const middle = between(before, after, share);
    const length = Math.hypot(after.x - before.x, after.y - before.y);
    const side = index % 2 ? 1 : -1;
    const outwards = {
      x: (side * (after.y - before.y)) / length,
      y: (-side * (after.x - before.x)) / length,
    };
    const out = swing.first + index * swing.growth;
    const size = smallest + index * growth;
    return {
      x: middle.x + outwards.x * out,
      y: middle.y + outwards.y * out,
      size,
    };
  });

const wide = pointsOf(WIDE);
const narrow = pointsOf(NARROW);

export const PLACES = RANKS.map((_, index) => {
  const at = (points: readonly Point[]): Point => points[index]!;
  const { x, y, size } = at(wide);
  const small = at(narrow);
  return {
    '--x': units(x),
    '--y': units(y),
    '--size': units(size),
    '--x-small': units(small.x),
    '--y-small': units(small.y),
    '--size-small': units(small.size),
  };
});

export interface Climb {
  shape: 'wide' | 'narrow';
  viewBox: string;
  climbed: string;
  ahead: string;
}

const draw = (points: readonly Spot[]): string => points.map(({ x, y }) => `${x},${y}`).join(' ');

function lines(points: readonly Point[], height: number): Pick<Climb, 'climbed' | 'ahead'> {
  const index = Math.floor(height);
  const from = points[index];
  if (!from) return { climbed: '', ahead: draw(points) };
  const next = points[index + 1] ?? from;
  const here = between(from, next, height - index);
  return {
    climbed: draw([...points.slice(0, index + 1), here]),
    ahead: draw([here, ...points.slice(index + 1)]),
  };
}

export function climbsTo(height: number): readonly Climb[] {
  return [
    { shape: 'wide', viewBox: WIDE.viewBox, ...lines(wide, height) },
    { shape: 'narrow', viewBox: NARROW.viewBox, ...lines(narrow, height) },
  ];
}
