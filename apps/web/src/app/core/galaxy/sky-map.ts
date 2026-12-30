import type { LobbyMode, SoloMode } from '@blubbio/shared';
import type { PassingView, SkyView, SkyBody, Spot } from './galaxy';

type Shape = 'wide' | 'narrow';

type Stop = Readonly<Record<Shape, Spot>> & { gone?: true };
type InMultiplayer = 'rooms' | 'room' | 'ranked';
type MenuView = Exclude<SkyView, SoloMode | InMultiplayer>;
type Spots = Readonly<Record<MenuView, Stop> & Partial<Record<SkyView, Stop>>>;

export const CLOSE_UPS: Readonly<Record<SoloMode, Spot>> = {
  sprint: { x: 120, y: 790, size: 640 },
  highscore: { x: 330, y: 375, size: 260 },
  survival: { x: 420, y: 500, size: 196 },
};
export const PLANET_SIZE = 200;
export const HOME_SIZE = 260;

type Bodies = Readonly<
  Record<Exclude<SkyBody, SoloMode>, Spots> &
    Record<SoloMode, Readonly<Record<Exclude<SkyView, InMultiplayer>, Stop>>>
>;

const ROOMS_CLUSTER: Spot = { x: 670, y: 540, size: 220 };
export const BODIES: Bodies = {
  ranked: {
    welcome: {
      wide: { x: 715, y: 490, size: 150 },
      narrow: { x: 335, y: 60, size: 74 },
    },
    start: {
      wide: { x: 238, y: 244, size: 104 },
      narrow: { x: 76, y: 262, size: 64 },
    },
    solo: {
      wide: { x: -400, y: -300, size: 300 },
      narrow: { x: -150, y: -100, size: 150 },
      gone: true,
    },
    multi: {
      wide: { x: 240, y: 466, size: 250 },
      narrow: { x: 112, y: 252, size: 108 },
    },
    rooms: {
      wide: { x: -400, y: 300, size: 400 },
      narrow: { x: -400, y: 160, size: 400 },
      gone: true,
    },
    ranked: {
      wide: { x: 500, y: 1655, size: 1760 },
      narrow: { x: 330, y: 200, size: 110 },
    },
  },
  rooms: {
    welcome: {
      wide: { x: 618, y: 398, size: 50 },
      narrow: { x: 326, y: 134, size: 26 },
    },
    start: {
      wide: { x: 366, y: 312, size: 100 },
      narrow: { x: 134, y: 300, size: 60 },
    },
    solo: {
      wide: { x: -260, y: -160, size: 220 },
      narrow: { x: -90, y: -40, size: 110 },
      gone: true,
    },
    multi: {
      wide: ROOMS_CLUSTER,
      narrow: { x: 290, y: 268, size: 92 },
    },
    rooms: {
      wide: ROOMS_CLUSTER,
      narrow: { x: 195, y: 420, size: 500 },
      gone: true,
    },
    ranked: {
      wide: { x: 1700, y: 900, size: 370 },
      narrow: { x: 560, y: 300, size: 120 },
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
    multi: {
      wide: { x: 60, y: 1240, size: 300 },
      narrow: { x: 90, y: 1000, size: 150 },
      gone: true,
    },
  },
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
    multi: {
      wide: { x: 1900, y: 1120, size: 220 },
      narrow: { x: 560, y: 620, size: 96 },
      gone: true,
    },
    sprint: {
      wide: CLOSE_UPS.sprint,
      narrow: { x: 100, y: 445, size: 270 },
    },
    highscore: {
      wide: { x: -500, y: 520, size: 420 },
      narrow: { x: -220, y: 260, size: 180 },
      gone: true,
    },
    survival: {
      wide: { x: -500, y: 260, size: 420 },
      narrow: { x: -220, y: 220, size: 180 },
      gone: true,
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
    multi: {
      wide: { x: 2200, y: 1060, size: 190 },
      narrow: { x: 680, y: 590, size: 84 },
      gone: true,
    },
    sprint: {
      wide: { x: 1000, y: 1300, size: 500 },
      narrow: { x: 420, y: 700, size: 220 },
      gone: true,
    },
    highscore: {
      wide: CLOSE_UPS.highscore,
      narrow: { x: 195, y: 290, size: 150 },
    },
    survival: {
      wide: { x: -420, y: 760, size: 380 },
      narrow: { x: -160, y: 420, size: 160 },
      gone: true,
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
    multi: {
      wide: { x: 2080, y: 1360, size: 160 },
      narrow: { x: 630, y: 740, size: 72 },
      gone: true,
    },
    sprint: {
      wide: { x: 1700, y: 1000, size: 440 },
      narrow: { x: 560, y: 520, size: 200 },
      gone: true,
    },
    highscore: {
      wide: { x: 1300, y: 1200, size: 420 },
      narrow: { x: 540, y: 420, size: 180 },
      gone: true,
    },
    survival: {
      wide: CLOSE_UPS.survival,
      narrow: { x: 195, y: 270, size: 104 },
    },
  },
};

export const MULTIPLAYER: Readonly<Record<Shape, Spot>> = {
  wide: { x: 294, y: 268, size: 184 },
  narrow: { x: 98, y: 278, size: 96 },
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
  multi: {
    wide: { x: 1500, y: 1300, size: 500 },
    narrow: { x: 560, y: 900, size: 200 },
    gone: true,
  },
};

export const STATION_SIZE = 160;
export const STATION: Stop = {
  wide: { x: 250, y: 640, size: STATION_SIZE },
  narrow: { x: 314, y: 207, size: 62 },
};

export const STATION_FROM_AFAR: Readonly<Record<SkyView, Stop>> = {
  welcome: {
    wide: { x: 1150, y: 640, size: 24 },
    narrow: { x: 225, y: 500, size: 14 },
    gone: true,
  },
  start: {
    wide: { x: 1150, y: 640, size: 24 },
    narrow: { x: 225, y: 500, size: 14 },
  },
  solo: {
    wide: { x: 1000, y: 720, size: 24 },
    narrow: { x: 351, y: 175, size: 14 },
  },
  multi: {
    wide: { x: 1000, y: 700, size: 24 },
    narrow: { x: 345, y: 175, size: 14 },
  },
  rooms: {
    wide: { x: 1120, y: 730, size: 24 },
    narrow: { x: 312, y: 143, size: 14 },
  },
  room: {
    wide: { x: 905, y: 610, size: 24 },
    narrow: { x: 355, y: 228, size: 14 },
  },
  ranked: {
    wide: { x: 600, y: 590, size: 24 },
    narrow: { x: 335, y: 125, size: 14 },
  },
  sprint: {
    wide: { x: 560, y: 420, size: 24 },
    narrow: { x: 320, y: 190, size: 14 },
  },
  highscore: {
    wide: { x: 690, y: 600, size: 24 },
    narrow: { x: 335, y: 125, size: 14 },
  },
  survival: {
    wide: { x: 740, y: 130, size: 24 },
    narrow: { x: 290, y: 118, size: 14 },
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

function isInMultiplayer(view: SkyView): view is InMultiplayer {
  return view === 'rooms' || view === 'room' || view === 'ranked';
}

function perView<T>(at: (view: SkyView) => T): Readonly<Record<SkyView, T>> {
  return {
    welcome: at('welcome'),
    start: at('start'),
    solo: at('solo'),
    multi: at('multi'),
    rooms: at('rooms'),
    room: at('room'),
    ranked: at('ranked'),
    sprint: at('sprint'),
    highscore: at('highscore'),
    survival: at('survival'),
  };
}

interface Backdrop {
  farStars: string;
  nearStars: string;
  horizon: string;
}

export const BACKDROPS: Readonly<Record<SkyView, Backdrop>> = {
  welcome: { farStars: 'scale(1.1)', nearStars: 'scale(1.2)', horizon: 'none' },
  start: {
    farStars: 'translate(-2%, -3%) scale(1.16)',
    nearStars: 'translate(-6%, -9%) scale(1.45)',
    horizon: 'translateY(25%)',
  },
  solo: {
    farStars: 'translate(-4%, -6%) scale(1.4)',
    nearStars: 'translate(-10%, -20%) scale(2.2)',
    horizon: 'translateY(60%)',
  },
  multi: {
    farStars: 'translate(4%, 5%) scale(1.4)',
    nearStars: 'translate(12%, 16%) scale(2.2)',
    horizon: 'translateY(60%)',
  },
  rooms: {
    farStars: 'translate(2%, 3%) scale(1.7)',
    nearStars: 'translate(6%, 8%) scale(3)',
    horizon: 'translateY(400%)',
  },
  room: {
    farStars: 'translate(1%, 2%) scale(2.1)',
    nearStars: 'translate(3%, 4%) scale(4)',
    horizon: 'translateY(400%)',
  },
  ranked: {
    farStars: 'translate(4%, -4%) scale(1.7)',
    nearStars: 'translate(12%, -10%) scale(3)',
    horizon: 'translateY(100%)',
  },
  sprint: {
    farStars: 'translate(-2%, -10%) scale(1.7)',
    nearStars: 'translate(-6%, -30%) scale(3)',
    horizon: 'translateY(100%)',
  },
  highscore: {
    farStars: 'translate(2%, -4%) scale(1.7)',
    nearStars: 'translate(6%, -12%) scale(3)',
    horizon: 'translateY(100%)',
  },
  survival: {
    farStars: 'translate(4%, -8%) scale(1.7)',
    nearStars: 'translate(10%, -25%) scale(3)',
    horizon: 'translateY(100%)',
  },
};

interface LayerPlace {
  transform: string;
  opacity: '0' | '1';
}

function layerOf(
  own: MenuView,
  away: string,
  onTheWayTo: Partial<Record<SkyView, string>> = {},
): Readonly<Record<SkyView, LayerPlace>> {
  return perView((view) =>
    view === own
      ? { transform: 'none', opacity: '1' }
      : { transform: onTheWayTo[view] ?? away, opacity: '0' },
  );
}

const zoomedAt = (x: number, y: number, scale: number): string =>
  `translate(${(1 - scale) * (x - 50)}%, ${(1 - scale) * (y - 50)}%) scale(${scale})`;

export const LAYERS = {
  welcome: layerOf('welcome', 'translateY(30%) scale(1.4)'),
  start: layerOf('start', zoomedAt(57, 58, 4), {
    welcome: 'scale(0.4)',
    multi: zoomedAt(20, 29, 4),
  }),
  solo: layerOf('solo', zoomedAt(57, 58, 0.2), {
    sprint: 'translate(13%, 12%) scale(2)',
    highscore: 'translate(-17%, -20%) scale(2)',
    survival: 'translate(-31%, -8%) scale(2)',
  }),
  multi: layerOf('multi', zoomedAt(20, 29, 0.2), {
    rooms: zoomedAt(46.5, 60, 4),
    room: zoomedAt(46.5, 60, 4),
    ranked: zoomedAt(16.7, 51.8, 2),
  }),
} as const;

export const MENU_ORBITS = [
  { layer: LAYERS.solo, x: 400, y: 520, rx: 750, ry: 260, tilt: -18 },
  { layer: LAYERS.multi, x: 450, y: 490, rx: 700, ry: 250, tilt: 12 },
] as const;

export const units = (count: number): string => `calc(var(--stage) * ${count})`;

export function fitted(text: string, size: { largest: number; wholeLine: number }): number {
  return Math.min(size.largest, size.wholeLine / (text.length || 1));
}

function move({ x, y, size }: Spot, drawn: number): string {
  return `translate(${units(x - drawn / 2)}, ${units(y - drawn / 2)}) scale(${size / drawn})`;
}

type Place = Readonly<Record<'--wide' | '--narrow' | 'opacity', string>>;

export function placeAt({ wide, narrow, gone }: Stop, drawn: number): Place {
  return {
    '--wide': move(wide, drawn),
    '--narrow': move(narrow, drawn),
    opacity: gone ? '0' : '1',
  };
}

export function placeOf(spots: Spots, drawn: number): Readonly<Record<SkyView, Place>> {
  return perView((view) =>
    placeAt(
      spots[view] ?? (isInMultiplayer(view) ? (spots.rooms ?? spots.multi) : spots.solo),
      drawn,
    ),
  );
}

function zoom(from: Spot, to: Spot): string {
  const by = to.size / from.size;
  return `translate(${units(to.x - by * from.x)}, ${units(to.y - by * from.y)}) scale(${by})`;
}

function zoomedPast(from: Stop, to: Stop): Place {
  return {
    '--wide': zoom(from.wide, to.wide),
    '--narrow': zoom(from.narrow, to.narrow),
    opacity: '0',
  };
}

const BADGE: Stop = {
  wide: { x: 1296, y: 54, size: 1 },
  narrow: { x: 351, y: 51, size: 1 },
};
const BADGE_CLOSE_UP: Stop = {
  wide: { ...BADGE.wide, size: 3 },
  narrow: { ...BADGE.narrow, size: 3 },
};

export const FLOWN_PAST: Readonly<Record<PassingView, Readonly<Record<SkyView, Place>>>> = {
  profile: perView(() => zoomedPast(BADGE, BADGE_CLOSE_UP)),
  notifications: perView((view) => zoomedPast(STATION_FROM_AFAR[view], STATION)),
};

const FAR_OFF = 0.3;

type RoomKind = SoloMode | 'ranked';

export const PLANET_OF: Readonly<Record<LobbyMode, RoomKind>> = {
  standard: 'ranked',
  sprint: 'sprint',
  highscore: 'highscore',
  survival: 'survival',
};

export const SMALL_ROOMS: Readonly<Record<RoomKind, Record<'resting' | 'picked', Spot>>> = {
  ranked: { resting: { x: -18, y: -17, size: 36 }, picked: { x: -23, y: -22, size: 40 } },
  sprint: { resting: { x: 24, y: -20, size: 25 }, picked: { x: 31, y: -26, size: 28 } },
  survival: { resting: { x: 20, y: 23, size: 28 }, picked: { x: 26, y: 29, size: 31 } },
  highscore: { resting: { x: -21, y: 27, size: 21 }, picked: { x: -27, y: 35, size: 24 } },
};
export const PICKED_IN_A_GROUP = 1.2;

export function smallRoomInTheMenu(kind: RoomKind, look: 'resting' | 'picked'): Spot {
  const unit = (ROOMS_CLUSTER.size * (look === 'picked' ? PICKED_IN_A_GROUP : 1)) / 100;
  const { x, y, size } = SMALL_ROOMS[kind][look];
  return { x: ROOMS_CLUSTER.x + x * unit, y: ROOMS_CLUSTER.y + y * unit, size: size * unit };
}

export const PULL_RINGS = [
  { rx: 135, ry: 62, strength: 0.3 },
  { rx: 220, ry: 101, strength: 0.2 },
  { rx: 320, ry: 147, strength: 0.14 },
  { rx: 430, ry: 197, strength: 0.1 },
  { rx: 550, ry: 253, strength: 0.07 },
] as const;

interface DriftingBubble {
  left: string;
  top: string;
  width: string;
  height: string;
  '--float-time': string;
}

const drifting = (bubbles: readonly (Spot & { time: number })[]): readonly DriftingBubble[] =>
  bubbles.map(({ x, y, size, time }) => ({
    left: units(x),
    top: units(y),
    width: units(size),
    height: units(size),
    '--float-time': `${time}s`,
  }));

export const PASSED_BUBBLES = drifting([
  { x: 700, y: 470, size: 34, time: 18 },
  { x: 650, y: 520, size: 18, time: 14 },
]);

export const FLUNG_BUBBLES = drifting([
  { x: 575, y: 180, size: 30, time: 16 },
  { x: 625, y: 250, size: 16, time: 12 },
  { x: 96, y: 540, size: 22, time: 19 },
]);

export const PULLED_BUBBLES = drifting([
  { x: 140, y: 300, size: 34, time: 18 },
  { x: 640, y: 330, size: 26, time: 15 },
  { x: 210, y: 640, size: 22, time: 21 },
  { x: 600, y: 640, size: 40, time: 17 },
  { x: 720, y: 500, size: 18, time: 13 },
  { x: 90, y: 480, size: 16, time: 19 },
]);

type ScenePlace = Place & { transformOrigin: string };

export function sceneOf(mode: SoloMode): Readonly<Record<SkyView, ScenePlace>> {
  const closeUp = CLOSE_UPS[mode];
  return perView((view) => {
    const open = view === mode;
    const around = ({ x, y, size }: Spot): string => {
      const scale = (size / closeUp.size) * (open ? 1 : FAR_OFF);
      return `translate(${units(x - closeUp.x)}, ${units(y - closeUp.y)}) scale(${scale})`;
    };
    const { wide, narrow } = BODIES[mode][isInMultiplayer(view) ? 'multi' : view];
    return {
      '--wide': around(wide),
      '--narrow': around(narrow),
      opacity: open ? '1' : '0',
      transformOrigin: `${units(closeUp.x)} ${units(closeUp.y)}`,
    };
  });
}

export type LinkPlace = Readonly<
  Record<
    '--wide' | '--narrow' | '--wide-size' | '--narrow-size' | '--reach' | '--picked-reach',
    string
  >
>;

interface Reach {
  resting: number;
  picked: number;
}

export const REACH: Readonly<Record<SkyBody | 'multiplayer' | 'singleplayer', Reach>> = {
  multiplayer: { resting: 1, picked: 1.11 },
  singleplayer: { resting: 0.94, picked: 1.025 },
  config: { resting: 1, picked: 1.4 },
  ranked: { resting: 1, picked: 1.25 },
  rooms: { resting: 0.96, picked: 1.15 },
  sprint: { resting: 1, picked: 1.25 },
  highscore: { resting: 1.16, picked: 1.35 },
  survival: { resting: 1, picked: 1.25 },
};

export function linkPlaceOf({ wide, narrow }: Stop, { resting, picked }: Reach): LinkPlace {
  const corner = ({ x, y, size }: Spot): string => `${units(x - size / 2)} ${units(y - size / 2)}`;
  return {
    '--wide': corner(wide),
    '--narrow': corner(narrow),
    '--wide-size': units(wide.size),
    '--narrow-size': units(narrow.size),
    '--reach': `${resting}`,
    '--picked-reach': `${picked}`,
  };
}

interface Constellation {
  name: string;
  view: SkyView;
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
  {
    name: 'The duel',
    view: 'multi',
    x: 90,
    y: 770,
    stars: [
      [0, 0],
      [80, 40],
      [40, 20],
      [80, 0],
      [0, 40],
    ],
    line: '0,0 80,40 40,20 80,0 0,40',
  },
  {
    name: 'The crown',
    view: 'ranked',
    x: 644,
    y: 84,
    stars: [
      [0, 8],
      [16, 28],
      [32, 0],
      [48, 28],
      [64, 8],
      [56, 48],
      [8, 48],
    ],
    line: '0,8 16,28 32,0 48,28 64,8 56,48 8,48 0,8',
  },
  {
    name: 'Bounce',
    view: 'sprint',
    x: 610,
    y: 210,
    stars: [
      [60, 62],
      [0, 31],
      [60, 0],
    ],
    line: '60,62 0,31 60,0',
  },
  {
    name: 'The hourglass',
    view: 'highscore',
    x: 640,
    y: 330,
    stars: [
      [0, 0],
      [44, 0],
      [22, 31],
      [44, 62],
      [0, 62],
    ],
    line: '0,0 44,0 22,31 44,62 0,62 22,31 0,0',
  },
];
