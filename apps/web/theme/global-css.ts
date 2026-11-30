import { defineGlobalStyles } from '@pandacss/dev';

export const globalCss = defineGlobalStyles({
  html: { colorScheme: 'dark', bg: 'bg.canvas' },
  'html, body': {
    color: 'fg.default',
    fontFamily: 'body',
    textStyle: 'body.default',
    overflowX: 'clip',
    WebkitTapHighlightColor: 'transparent',
  },
  a: { color: 'inherit', textDecoration: 'none' },
  // Keeps the visible focus ring for keyboard users only.
  ':focus:not(:focus-visible)': { outline: 'none' },
  ':focus-visible': { layerStyle: 'focusRing' },
  '::selection': { bg: 'accent.default', color: 'fg.inverted' },
  '@media (prefers-reduced-motion: reduce)': {
    '*, *::before, *::after': { animationDuration: '0.01ms', transitionDuration: '0.01ms' },
  },
});
