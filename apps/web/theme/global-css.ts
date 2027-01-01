import { defineGlobalStyles } from '@pandacss/dev';
import { STAGE } from './screens';

export const globalCss = defineGlobalStyles({
  html: {
    colorScheme: 'dark',
    bg: 'bg.canvas',
    '--stage': 'min(100vw / 390, 1.3px)',
    sm: { '--stage': 'clamp(0.82px, 100svh / 1000, 1.5px)' },
    _wide: { '--stage': `min(100vw / ${STAGE.width}, 100dvh / ${STAGE.height})` },
  },
  'html, body': {
    color: 'fg.default',
    fontFamily: 'body',
    textStyle: 'body.default',
    overflowX: 'clip',
    WebkitTapHighlightColor: 'transparent',
  },
  'app-root': { display: 'block', pos: 'relative', isolation: 'isolate', minH: 'screen' },
  'app-root:has(> [data-galaxy])': { overflow: 'clip' },
  '[data-galaxy]': {
    color: 'fg.default',
    fontFamily: 'galaxy',
  },
  'app-root[inert] :is([data-galaxy], [data-galaxy] *)': {
    animationPlayState: 'paused !important',
  },
  '[data-paper]': { colorScheme: 'light', bg: 'bg.canvas', color: 'fg.default' },
  a: { color: 'inherit', textDecoration: 'none' },
  ':focus:not(:focus-visible)': { outline: 'none' },
  ':focus-visible': { layerStyle: 'focusRing' },
  '::selection': { bg: 'accent.default', color: 'fg.inverted' },
  '@media (prefers-reduced-motion: reduce)': {
    '*, *::before, *::after': { animationDuration: '0.01ms', transitionDuration: '0.01ms' },
    '[data-galaxy], [data-galaxy] *': {
      animationDuration: '0.01ms !important',
      animationDelay: '0s !important',
      animationIterationCount: '1 !important',
      transitionDuration: '0.01ms !important',
      transitionDelay: '0s !important',
    },
  },
});
