import { css } from 'styled-system/css';
import type { PickablePlanet } from './galaxy';

const leaving = css.raw({
  pos: 'absolute',
  insetX: '0',
  insetBlockStart: '0',
  pointerEvents: 'none',
});

export const GALAXY_PAGE_STYLES = {
  page: css({
    display: 'flex',
    justifyContent: 'center',
    alignItems: { base: 'flex-start', _wide: 'center' },
    w: 'full',
    minH: { _wide: 'screen' },
    overflowX: 'clip',
  }),
  flyingPast: css(leaving, { animation: 'flyPast' }),
  fadingOut: css(leaving, { animation: 'fadeOut' }),
  stage: css({
    pos: 'relative',
    display: 'flex',
    flexDir: 'column',
    gap: '32',
    stageW: { base: 390, _wide: 1440 },
    minH: { _wide: 'stage' },
    px: { base: '20', _wide: '0' },
    py: { base: '16', _wide: '0' },
  }),
};

export const PLANET_COLORS: Readonly<Record<PickablePlanet, string>> = {
  multiplayer: css({ '--planet': '{colors.mode.multiplayer}' }),
  singleplayer: css({ '--planet': '{colors.mode.singleplayer}' }),
  config: css({ '--planet': '{colors.mode.config}' }),
  sprint: css({ '--planet': '{colors.mode.sprint}' }),
  highscore: css({ '--planet': '{colors.mode.highscore}' }),
  survival: css({ '--planet': '{colors.mode.survival}' }),
};

export const ROUND_BUTTON = css.raw({
  display: 'grid',
  placeItems: 'center',
  rounded: 'full',
  bg: '[var(--planet)]',
  layerStyle: 'planetRing',
  color: 'sky.ink',
  textStyle: 'galaxy.title',
  rotate: '-8deg',
  animationStyle: 'pop',
  after: 520,
  transitionProperty: 'background-color, box-shadow, scale',
  transitionDuration: 'normal',
  _hover: { scale: '1.06' },
  _active: { scale: '0.98' },
});

export const PAPER_CARD = css.raw({
  display: 'flex',
  flexDir: 'column',
  alignItems: 'flex-start',
  stageGap: { base: 16, _wide: 13 },
  stagePt: { base: 32, _wide: 27 },
  stagePb: { base: 32, _wide: 27 },
  stagePs: { base: 20, _wide: 27 },
  stagePe: { base: 20, _wide: 27 },
  layerStyle: 'planetCard',
  rounded: 'card',
  rotate: { _wide: '3deg' },
  transformOrigin: 'top right',
  pos: { _wide: 'absolute' },
  stageX: { _wide: 1000 },
  insetBlockStart: { _wide: 'pickedCardTop' },
  stageW: { _wide: 380 },
  animationStyle: 'glideIn',
  after: 400,
});
