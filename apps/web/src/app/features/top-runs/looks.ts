import { PLACE_COLORS } from '../../core/game/place-color';
import { css } from 'styled-system/css';
import { LISTS_ARRIVE_MS } from '../../core/motion/arrivals';
import type { RowsLook } from '../../ui/runs-to-come/runs-to-come';

const arriving = css.raw({ animationStyle: 'glideRight' });
const LEVEL = css(arriving, { '--depth': '12%', gridColumn: '1 / -1' });

const DEPTHS = [
  css(arriving, { stagePs: 0, '--depth': '36%' }),
  css(arriving, { stagePs: { base: 3, _wide: 6 }, '--depth': '33%' }),
  css(arriving, { stagePs: { base: 6, _wide: 12 }, '--depth': '29%' }),
  css(arriving, { stagePs: { base: 9, _wide: 18 }, '--depth': '26%' }),
  css(arriving, { stagePs: { base: 12, _wide: 24 }, '--depth': '22%' }),
  css(arriving, { stagePs: { base: 15, _wide: 30 }, '--depth': '19%' }),
  css(arriving, { stagePs: { base: 18, _wide: 36 }, '--depth': '16%' }),
  css(arriving, { stagePs: { base: 21, _wide: 42 }, '--depth': '13%' }),
  css(arriving, { stagePs: { base: 24, _wide: 48 }, '--depth': '10%' }),
];
const DEEPEST = css(arriving, { stagePs: { base: 27, _wide: 54 }, '--depth': '7%' });

export const detail = css.raw({
  textStyle: 'galaxy.detail',
  color: '[var(--quiet)]',
  whiteSpace: 'nowrap',
  fontVariantNumeric: 'tabular-nums',
});

export const LEADERBOARD = {
  root: css({ display: 'flex', flexDir: 'column', stageGap: 6 }),
  head: css({
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8',
    flexShrink: '0',
    stagePb: 6,
    color: 'fg.muted',
    textStyle: 'galaxy.label',
    animationStyle: 'rise',
    after: LISTS_ARRIVE_MS,
  }),
  heading: css({ textStyle: 'galaxy.section', color: 'fg.default', flexGrow: '1' }),
  note: css({ textStyle: 'galaxy.label', animationStyle: 'rise' }),
  name: css({ minW: '0' }),
  boards: css({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gridTemplateRows: { _wide: 'minmax(0, 1fr)' },
    flex: { _wide: '1' },
    minH: '0',
  }),
  leaving: css({ animation: 'fadeOut', pointerEvents: 'none' }),
};

const runs = css.raw({
  gridArea: '1 / 1',
  display: 'flex',
  flexDir: 'column',
  stageGap: 6,
  minH: '0',
  containerType: { _wide: 'size' },
  transition: 'opacity',
  '&[data-waiting]': { opacity: 'inactive' },
});

const row = css.raw({
  display: 'grid',
  gridTemplateColumns: 'minmax(1.6em, auto) minmax(0, 1fr)',
  gridAutoFlow: 'column',
  gridAutoColumns: 'auto',
  alignItems: 'center',
  gap: { base: '8', _wide: '12' },
  minH: { base: 'run', _wide: '[var(--run)]' },
  flexShrink: '0',
  px: { base: '12', _wide: '16' },
  rounded: 'full',
  textStyle: 'galaxy.row',
  '--quiet': '{colors.fg.muted}',
});

const podiumRow = css.raw(row, { px: { base: '4', _wide: '16' } });
const podiumToCome = css.raw(podiumRow, { bg: 'bg.surface', opacity: 'haze' });
const filled = css.raw({
  bg: 'fg.default',
  color: 'bg.canvas',
  '--quiet': '{colors.bg.canvas}',
  '--colors-accent-focus': '{colors.bg.canvas}',
});
const outlined = css.raw(row, {
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'sky.line',
});

const medal = css.raw({
  display: 'grid',
  placeItems: 'center',
  w: 'iconLg',
  maxW: { _wide: '[var(--run)]' },
  h: 'iconLg',
  maxH: { _wide: '[var(--run)]' },
  rounded: 'full',
});
const MEDALS = [
  css(medal, { bg: 'medal.gold' }),
  css(medal, { bg: 'medal.silver' }),
  css(medal, { bg: 'medal.bronze' }),
];
const NO_MEDAL = css(medal);

const planet = css.raw({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gridRow: '1',
  justifySelf: 'center',
  alignSelf: 'center',
  w: '[var(--size)]',
  h: '[var(--size)]',
  rounded: 'full',
  animationStyle: 'adrift',
  layerStyle: 'floating',
});
const PLANETS = [
  css(planet, {
    gridColumn: '2',
    '--size': { base: 'calc(var(--stage) * 110)', _wide: 'calc(var(--stage) * 190)' },
    color: 'medal.gold',
    '--float-time': '9s',
    '--float-to': '4px 0',
    '--float-tilt': '2deg',
  }),
  css(planet, {
    gridColumn: '1',
    '--size': { base: 'max(86px, calc(var(--stage) * 100))', _wide: 'calc(var(--stage) * 166)' },
    color: 'medal.silver',
    '--float-time': '7s',
    '--float-to': '3px -5px',
    '--float-tilt': '-2deg',
  }),
  css(planet, {
    gridColumn: '3',
    '--size': { base: 'max(86px, calc(var(--stage) * 96))', _wide: 'calc(var(--stage) * 152)' },
    color: 'medal.bronze',
    '--float-time': '8s',
    '--float-to': '4px -4px',
    '--float-tilt': '3deg',
  }),
];

const list = css.raw({
  display: 'flex',
  flexDir: 'column',
  stageGap: 6,
  minH: '0',
  overflowY: { _wide: 'auto' },
  pos: 'relative',
  start: { _wide: '-48' },
  w: { _wide: '[calc(100% + 48px)]' },
  ps: { _wide: '48' },
  scrollbarWidth: 'thin',
  scrollbarColor: '[{colors.sky.line} transparent]',
});

const TEN = css(runs, { '--run': 'token(sizes.runOfTen)' });
const TEN_AND_YOU = css(runs, { '--run': 'token(sizes.runOfEleven)' });

interface Look extends RowsLook {
  boardAndYou: string;
  run: string;
  you: string;
  medals: readonly string[];
  noMedal: string;
}

export const LOOKS: Readonly<Record<'sinking' | 'podium' | 'planets', Look>> = {
  sinking: {
    planets: 0,
    board: TEN,
    boardAndYou: TEN_AND_YOU,
    list: css(list),
    places: DEPTHS,
    otherPlaces: DEEPEST,
    run: css(row, { layerStyle: 'run' }),
    toCome: css(row, { layerStyle: 'run' }),
    you: css(row, { layerStyle: 'yourRun' }),
    medals: PLACE_COLORS,
    noMedal: '',
  },
  podium: {
    planets: 0,
    board: TEN,
    boardAndYou: TEN_AND_YOU,
    list: css(list),
    places: [],
    otherPlaces: LEVEL,
    run: css(podiumRow),
    toCome: css(podiumToCome),
    you: css(podiumRow, filled),
    medals: MEDALS,
    noMedal: NO_MEDAL,
  },
  planets: {
    planets: PLANETS.length,
    board: css(runs, { '--run': 'token(sizes.runOfSeven)' }),
    boardAndYou: css(runs, { '--run': 'token(sizes.runOfEight)' }),
    list: css(list, {
      display: 'grid',
      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
      gridTemplateRows: { base: '[calc(var(--stage) * 136)]', _wide: 'token(sizes.topPlanets)' },
      stagePt: 10,
      stagePb: 10,
    }),
    places: PLANETS,
    otherPlaces: LEVEL,
    run: css(outlined),
    toCome: css(outlined),
    you: css(outlined, filled),
    medals: [],
    noMedal: '',
  },
};
