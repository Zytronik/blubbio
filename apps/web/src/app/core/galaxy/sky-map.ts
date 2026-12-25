import type { SoloMode } from '@blubbio/shared';
import type { GalaxyView, LonePlanet } from './galaxy';

type Shape = 'wide' | 'narrow';

interface Spot {
  x: number;
  y: number;
  size: number;
}

type Spots = Readonly<Record<GalaxyView, Readonly<Record<Shape, Spot>> & { gone?: true }>>;

export const PLANET_SIZE = 200;
export const HOME_SIZE = 260;

export const PLANETS: Readonly<Record<LonePlanet, Spots>> = {
  multiplayer: {
    welcome: {
      wide: { x: 715, y: 490, size: 150 },
      narrow: { x: 335, y: 60, size: 74 },
    },
    start: {
      wide: { x: 290, y: 262, size: 120 },
      narrow: { x: 90, y: 280, size: 84 },
    },
    solo: {
      wide: { x: -400, y: -300, size: 300 },
      narrow: { x: -150, y: -100, size: 150 },
      gone: true,
    },
  },
  config: {
    welcome: {
      wide: { x: 1402, y: 540, size: 56 },
      narrow: { x: 345, y: 205, size: 30 },
    },
    start: {
      wide: { x: 210, y: 530, size: 120 },
      narrow: { x: 108, y: 448, size: 84 },
    },
    solo: {
      wide: { x: -400, y: 560, size: 300 },
      narrow: { x: -150, y: 500, size: 150 },
      gone: true,
    },
  },
};

export const MODES: Readonly<Record<SoloMode, Spots>> = {
  sprint: {
    welcome: {
      wide: { x: 98, y: 72, size: 44 },
      narrow: { x: 30, y: 30, size: 17 },
    },
    start: {
      wide: { x: 800, y: 488, size: 84 },
      narrow: { x: 242, y: 258, size: 50 },
    },
    solo: {
      wide: { x: 190, y: 445, size: 220 },
      narrow: { x: 84, y: 253, size: 96 },
    },
  },
  highscore: {
    welcome: {
      wide: { x: 162, y: 62, size: 36 },
      narrow: { x: 55, y: 26, size: 14 },
    },
    start: {
      wide: { x: 914, y: 466, size: 70 },
      narrow: { x: 306, y: 248, size: 40 },
    },
    solo: {
      wide: { x: 480, y: 495, size: 190 },
      narrow: { x: 205, y: 280, size: 84 },
    },
  },
  survival: {
    welcome: {
      wide: { x: 140, y: 120, size: 31 },
      narrow: { x: 46, y: 49, size: 12 },
    },
    start: {
      wide: { x: 874, y: 576, size: 62 },
      narrow: { x: 284, y: 310, size: 36 },
    },
    solo: {
      wide: { x: 762, y: 550, size: 160 },
      narrow: { x: 318, y: 268, size: 72 },
    },
  },
};

export const SINGLEPLAYER: Readonly<Record<Shape, Spot>> = {
  wide: { x: 856, y: 520, size: 200 },
  narrow: { x: 272, y: 278, size: 112 },
};

export const HOME: Spots = {
  welcome: {
    wide: { x: 144, y: 356, size: 74 },
    narrow: { x: 48, y: 186, size: 44 },
  },
  start: {
    wide: { x: 560, y: 470, size: 260 },
    narrow: { x: 300, y: 453, size: 100 },
  },
  solo: {
    wide: { x: -400, y: 300, size: 500 },
    narrow: { x: -200, y: 500, size: 200 },
    gone: true,
  },
};

interface Orbits {
  shape: Shape;
  viewBox: string;
  x: number;
  y: number;
  radii: readonly (readonly [number, number])[];
}

export const ORBITS: readonly Orbits[] = [
  {
    shape: 'wide',
    viewBox: '0 0 1440 900',
    x: HOME.start.wide.x,
    y: HOME.start.wide.y,
    radii: [
      [380, 230],
      [580, 360],
      [780, 490],
    ],
  },
  {
    shape: 'narrow',
    viewBox: '0 0 390 844',
    x: 195,
    y: 328,
    radii: [
      [160, 110],
      [250, 180],
    ],
  },
];

const units = (count: number): string => `calc(var(--stage) * ${count})`;

function move({ x, y, size }: Spot, drawn: number): string {
  return `translate(${units(x - drawn / 2)}, ${units(y - drawn / 2)}) scale(${size / drawn})`;
}

type Place = Readonly<Record<'--wide' | '--narrow' | 'opacity', string>>;

export function placeOf(spots: Spots, drawn: number): Readonly<Record<GalaxyView, Place>> {
  const place = ({ wide, narrow, gone }: Spots[GalaxyView]): Place => ({
    '--wide': move(wide, drawn),
    '--narrow': move(narrow, drawn),
    opacity: gone ? '0' : '1',
  });
  return {
    welcome: place(spots.welcome),
    start: place(spots.start),
    solo: place(spots.solo),
  };
}

export type LinkPlace = Readonly<
  Record<'--wide' | '--narrow' | '--wide-size' | '--narrow-size', string>
>;

export function linkPlaceOf({ wide, narrow }: Spots[GalaxyView]): LinkPlace {
  const corner = ({ x, y, size }: Spot): string => `${units(x - size / 2)} ${units(y - size / 2)}`;
  return {
    '--wide': corner(wide),
    '--narrow': corner(narrow),
    '--wide-size': units(wide.size),
    '--narrow-size': units(narrow.size),
  };
}

interface Constellation {
  name: string;
  view: GalaxyView;
  x: number;
  y: number;
  stars: readonly (readonly [number, number])[];
  line: string;
}

export const CONSTELLATIONS: readonly Constellation[] = [
  {
    name: 'The cannon',
    view: 'welcome',
    x: 620,
    y: 50,
    stars: [
      [0, 57],
      [30, 37],
      [70, 37],
      [100, 57],
      [85, 2],
    ],
    line: '0,57 30,37 70,37 100,57 70,37 85,2',
  },
  {
    name: 'Bubble cluster',
    view: 'start',
    x: 530,
    y: 660,
    stars: [
      [17, 0],
      [47, 0],
      [62, 26],
      [47, 52],
      [17, 52],
      [2, 26],
    ],
    line: '17,0 47,0 62,26 47,52 17,52 2,26 17,0',
  },
  {
    name: 'Rainbow arc',
    view: 'start',
    x: 770,
    y: 42,
    stars: [
      [2, 58],
      [27, 20],
      [67, 2],
      [107, 2],
      [147, 20],
      [172, 58],
    ],
    line: '2,58 27,20 67,2 107,2 147,20 172,58',
  },
  {
    name: 'The combo',
    view: 'solo',
    x: 80,
    y: 770,
    stars: [
      [0, 40],
      [30, 10],
      [60, 40],
      [90, 10],
      [120, 40],
    ],
    line: '0,40 30,10 60,40 90,10 120,40',
  },
];
