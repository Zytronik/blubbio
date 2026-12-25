import { css } from 'styled-system/css';

export const GALAXY_PAGE_STYLES = {
  page: css({
    display: 'flex',
    justifyContent: 'center',
    alignItems: { base: 'flex-start', _wide: 'center' },
    w: 'full',
    minH: { _wide: 'screen' },
    overflowX: 'clip',
  }),
  leaving: css({ pos: 'absolute', insetX: '0', insetBlockStart: '0', pointerEvents: 'none' }),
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
