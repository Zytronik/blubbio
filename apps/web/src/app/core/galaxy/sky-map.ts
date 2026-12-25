import type { GalaxyView, PlanetName } from './galaxy';

type Shape = 'wide' | 'narrow';

interface Spot {
  x: number;
  y: number;
  size: number;
}

type Spots = Readonly<Record<GalaxyView, Readonly<Record<Shape, Spot>>>>;

export const PLANET_SIZE = 200;
export const HOME_SIZE = 260;

export const PLANETS: Readonly<Record<PlanetName, Spots>> = {
  multiplayer: {
    welcome: {
      wide: { x: 715, y: 490, size: 150 },
      narrow: { x: 335, y: 60, size: 74 },
    },
    start: {
      wide: { x: 290, y: 262, size: 120 },
      narrow: { x: 90, y: 280, size: 84 },
    },
  },
  singleplayer: {
    welcome: {
      wide: { x: 135, y: 85, size: 90 },
      narrow: { x: 40, y: 36, size: 34 },
    },
    start: {
      wide: { x: 820, y: 530, size: 120 },
      narrow: { x: 270, y: 280, size: 84 },
    },
  },
  config: {
    welcome: {
      wide: { x: 1402, y: 540, size: 56 },
      narrow: { x: 345, y: 205, size: 30 },
    },
    start: {
      wide: { x: 210, y: 530, size: 120 },
      narrow: { x: 100, y: 448, size: 84 },
    },
  },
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

type Place = Readonly<Record<'--wide' | '--narrow', string>>;

export function placeOf(spots: Spots, drawn: number): Readonly<Record<GalaxyView, Place>> {
  const place = ({ wide, narrow }: Spots[GalaxyView]): Place => ({
    '--wide': move(wide, drawn),
    '--narrow': move(narrow, drawn),
  });
  return { welcome: place(spots.welcome), start: place(spots.start) };
}

type LinkPlace = Readonly<Record<'--wide' | '--narrow' | '--wide-size' | '--narrow-size', string>>;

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
    x: 640,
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
];
