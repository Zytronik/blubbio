import { css } from 'styled-system/css';
import type { PickablePlanet } from './galaxy';
import { fitted } from './sky-map';
import { units } from './stage';

export const LEAVING = css.raw({
  pos: 'absolute',
  insetX: '0',
  insetBlockStart: '0',
  pointerEvents: 'none',
});

export const GOES_FIRST = css.raw({ _flyingBack: { animation: 'fadeOut' } });

export const TAKES_ITS_TIME = css.raw({ '--longest-wait': '10s' });

export const SWELLS_SOFTLY = css({ '--swell': '{easings.flight}' });

export const NAME_ON_PLANET = css.raw({
  textStyle: 'galaxy.roomName',
  fontSize: { base: '[var(--name-small)]', _wide: '[var(--name)]' },
});

const LARGEST_NAME = 40;
const NAME_ON_A_PHONE = 0.52;

export function nameOnPlanet(
  username: string,
  wholeLine: number,
): Readonly<Record<'--name' | '--name-small', string>> {
  const size = fitted(username, { largest: LARGEST_NAME, wholeLine });
  return {
    '--name': units(size),
    '--name-small': `max(0.8125rem, ${units(size * NAME_ON_A_PHONE)})`,
  };
}

export const GALAXY_PAGE_STYLES = {
  page: css({
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    w: 'full',
    minH: { _wide: 'screen' },
    paddingBlockStart: { _wide: '[calc(({sizes.screen} - {sizes.stage}) / 2)]' },
    overflowX: 'clip',
    overflowY: { _wide: 'clip' },
  }),
  flyingPast: css(LEAVING, { animation: 'flyPast' }),
  fadingOut: css(LEAVING, { animation: 'fadeOut' }),
  stage: css({
    pos: 'relative',
    display: 'flex',
    flexDir: 'column',
    gap: '32',
    stageW: { base: 390 },
    w: { _wide: 'stageWidth' },
    minH: { _wide: 'stage' },
    px: { base: '20', _wide: '0' },
    py: { base: '16', _wide: '0' },
  }),
};

const dark = css.raw({ '--on-planet': '{colors.sky.star}' });
const bright = css.raw({ '--on-planet': '{colors.sky.ink}' });

export const PLANET_COLORS: Readonly<Record<PickablePlanet, string>> = {
  multiplayer: css(dark, { '--planet': '{colors.mode.multiplayer}' }),
  ranked: css(dark, { '--planet': '{colors.mode.ranked}' }),
  rooms: css(dark, { '--planet': '{colors.mode.rooms}' }),
  singleplayer: css(bright, { '--planet': '{colors.mode.singleplayer}' }),
  config: css(bright, { '--planet': '{colors.mode.config}' }),
  sprint: css(bright, { '--planet': '{colors.mode.sprint}' }),
  highscore: css(bright, { '--planet': '{colors.mode.highscore}' }),
  survival: css(bright, { '--planet': '{colors.mode.survival}' }),
};

export const PAGE_TITLE = css.raw({
  pos: 'absolute',
  stageX: { base: 20, _wide: 60 },
  insetBlockStart: { base: 'phoneTitleTop' },
  transform: { base: 'rotate(-3deg)', _wide: 'rotate(-8deg)' },
  transformOrigin: 'top left',
  animationStyle: 'rise',
  after: 320,
});

export const ROUND_BUTTON = css.raw({
  display: 'grid',
  placeItems: 'center',
  rounded: 'full',
  bg: '[var(--planet)]',
  layerStyle: 'planetRing',
  color: '[var(--on-planet)]',
  textStyle: 'galaxy.title',
  rotate: '-8deg',
  animationStyle: 'pop',
  after: 520,
  cursor: 'pointer',
  transitionProperty: 'background-color, box-shadow, scale',
  transitionDuration: 'normal',
  _hover: { scale: '1.06' },
  _active: { scale: '0.98' },
  _disabled: { opacity: 'muted', cursor: 'not-allowed', _hover: { scale: 'none' } },
});

export const CARD_BUTTON = css.raw({
  display: 'grid',
  placeItems: 'center',
  rounded: 'mode',
  bg: 'sky.star',
  color: 'sky.ink',
  layerStyle: 'planetPop',
  '--pop': 'var(--planet)',
  textStyle: 'galaxy.card',
  cursor: 'pointer',
  animationStyle: 'pop',
  after: 520,
  transitionProperty: 'transform, box-shadow, opacity',
  transitionDuration: 'fast',
  _disabled: { opacity: 'muted', cursor: 'not-allowed' },
  _enabled: {
    _hover: {
      layerStyle: 'planetPopIn',
      _before: { content: '""', pos: 'absolute', inset: '-8', rounded: 'mode' },
    },
  },
});

export const CORNER = { x: 1365, y: 701, size: 150 };

export const CORNER_BUTTON = css.raw(ROUND_BUTTON, {
  flexShrink: '0',
  pos: { base: 'relative', _wide: 'absolute' },
  stageX: { _wide: CORNER.x - CORNER.size / 2 },
  stageY: { _wide: CORNER.y - CORNER.size / 2 },
  stageW: { base: 130, _wide: CORNER.size },
  stageH: { base: 130, _wide: CORNER.size },
});

export const PAPER = css.raw({
  stagePt: { base: 32, _wide: 27 },
  stagePb: { base: 32, _wide: 27 },
  stagePs: { base: 20, _wide: 27 },
  stagePe: { base: 20, _wide: 27 },
  layerStyle: 'planetCard',
  rounded: 'card',
  rotate: { _wide: '3deg' },
  transformOrigin: 'top right',
});

export const PAPER_CARD = css.raw(PAPER, {
  display: 'flex',
  flexDir: 'column',
  alignItems: 'flex-start',
  stageGap: { base: 16, _wide: 13 },
  pos: { _wide: 'absolute' },
  end: { _wide: 'contentEnd' },
  insetBlockStart: { _wide: 'pickedCardTop' },
  stageW: { _wide: 380 },
  animationStyle: 'glideIn',
  after: 400,
});
