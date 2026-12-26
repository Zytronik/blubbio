import type { LobbyMode, RoomSummary, SoloMode } from '@blubbio/shared';

const SIZES: Readonly<Record<LobbyMode, readonly number[]>> = {
  standard: [1.06, 0.76, 0.9, 0.82],
  sprint: [0.8, 1, 0.88],
  highscore: [0.82, 0.88],
  survival: [0.8, 1, 0.86],
};
const TILTS = [-28, 34, 0, 62, -52];
const REACH: Readonly<Record<LobbyMode, number>> = {
  standard: 1,
  sprint: 1,
  highscore: 1.24,
  survival: 1.14,
};
const CELL_RADIUS = 50;
const ORBIT_RADIUS = 42;
const PLANET_RADIUS = 32;
const CLEARANCE = 7;

export const ORBIT_SCALE = ORBIT_RADIUS / CELL_RADIUS;

export const PLANET_OF: Readonly<Record<LobbyMode, SoloMode | 'ranked'>> = {
  standard: 'ranked',
  sprint: 'sprint',
  highscore: 'highscore',
  survival: 'survival',
};

export interface RoomLook {
  planetShare: number;
  tilt: number;
  flat: number;
  firstMoon: number;
  turnSeconds: number;
  backwards: boolean;
}

function numberOf(id: string): number {
  return [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 1_000_003, 7);
}

export function lookOf({ id, mode }: Pick<RoomSummary, 'id' | 'mode'>): RoomLook {
  const seed = numberOf(id);
  const sizes = SIZES[mode];
  const size = sizes[seed % sizes.length] ?? 1;
  const flattest = Math.min(1, (PLANET_RADIUS * size * REACH[mode] + CLEARANCE) / ORBIT_RADIUS);
  return {
    planetShare: (PLANET_RADIUS * size) / CELL_RADIUS,
    tilt: TILTS[seed % TILTS.length] ?? 0,
    flat: seed % 4 === 3 ? 1 : flattest,
    firstMoon: seed % 360,
    turnSeconds: 40 + (seed % 50),
    backwards: seed % 2 === 1,
  };
}
