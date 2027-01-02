import { token } from 'styled-system/tokens';
import { STAGE } from '../../../../theme/screens';
import type { PassingView, Spot } from './galaxy';
import { type Stop, units } from './stage';

export const BADGE: Stop = {
  wide: { x: 1376, y: 54, size: 1 },
  narrow: { x: 351, y: 51, size: 1 },
};
export const BADGE_CLOSE_UP: Stop = {
  wide: { ...BADGE.wide, size: 3 },
  narrow: { ...BADGE.narrow, size: 3 },
};

export const DESKTOP_WINDOW: Spot = { x: 440, y: 474, size: 760 };
export const SATELLITE_BESIDE_WINDOW: Spot = { x: 837, y: 139, size: 76.8 };
const SATELLITE_ABOVE_THE_SCREEN: Spot = { x: 700, y: -268, size: 120 };

const MOON_SIZE = 48;
export const MOONS_CLOSE_UP = 6;
export const SATELLITE_INDEX = 1;
const ROW = {
  paddingStart: 60,
  linkWidth: 100,
  labelHeightOnAFullStage: 22.5,
  gapPx: 16,
  labelGapPx: 8,
  bottomPx: 32,
};
const SEAT_OF_THE_SATELLITE = {
  x: ROW.paddingStart + ROW.linkWidth * (SATELLITE_INDEX + 0.5),
  pxAcross: ROW.gapPx * SATELLITE_INDEX,
  pxUp: ROW.bottomPx + ROW.labelGapPx,
};

export function fromTheRow({
  x,
  y,
  size,
}: Spot): Readonly<Record<'--across' | '--up' | '--grown', string>> {
  const { pxAcross, pxUp } = SEAT_OF_THE_SATELLITE;
  const label = `${token.var('fontSizes.stageLabel')} * ${token.var('lineHeights.normal')}`;
  const belowTheMiddle = y - STAGE.height / 2;
  return {
    '--across': `calc(${units(x - SEAT_OF_THE_SATELLITE.x)} - ${pxAcross}px)`,
    '--up': `calc(50dvh - ${units(belowTheMiddle + MOON_SIZE / 2)} - ${label} - ${pxUp}px)`,
    '--grown': `${size / MOON_SIZE}`,
  };
}

export const SATELLITE: Stop = {
  wide: {
    x: SEAT_OF_THE_SATELLITE.x + SEAT_OF_THE_SATELLITE.pxAcross,
    y: STAGE.height - ROW.labelHeightOnAFullStage - MOON_SIZE / 2 - SEAT_OF_THE_SATELLITE.pxUp,
    size: MOON_SIZE,
  },
  narrow: { x: 195, y: 740, size: MOON_SIZE },
};
export const SATELLITE_CLOSE_UP: Stop = {
  wide: { ...DESKTOP_WINDOW, size: MOONS_CLOSE_UP * MOON_SIZE },
  narrow: { x: 195, y: 330, size: MOONS_CLOSE_UP * MOON_SIZE },
};

function movedByTheZoom(spot: Spot, from: Spot, to: Spot): Spot {
  const by = to.size / from.size;
  return {
    x: to.x + by * (spot.x - from.x),
    y: to.y + by * (spot.y - from.y),
    size: by * spot.size,
  };
}

export const SATELLITE_DURING: Readonly<Record<PassingView, Spot>> = {
  download: SATELLITE_BESIDE_WINDOW,
  notifications: SATELLITE_ABOVE_THE_SCREEN,
  profile: movedByTheZoom(SATELLITE_BESIDE_WINDOW, BADGE.wide, BADGE_CLOSE_UP.wide),
};
