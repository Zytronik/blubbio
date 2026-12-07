import { defineTokens } from '@pandacss/dev';

export const tokens = defineTokens({
  colors: {
    magenta: { 500: { value: '#da0063' } },
    teal: { 500: { value: '#0ca789' } },
    yellow: { 400: { value: '#fac710' } },
    mint: { 500: { value: '#1db39d' } },
    green: {
      500: { value: '#11b287' },
      700: { value: '#0b7a5c' },
    },
    orange: { 500: { value: '#f2711c' } },
    crimson: { 700: { value: '#a00018' } },
    plum: { 700: { value: '#812151' } },
    gray: {
      950: { value: '#000000' },
      900: { value: '#1e1e1e' },
      800: { value: '#353535' },
      500: { value: '#8f8f8f' },
      300: { value: '#bbbbbb' },
      50: { value: '#ffffff' },
    },
    red: {
      400: { value: '#ff6b6b' },
      700: { value: '#b3261e' },
    },
    // The old game's bubbles: far apart, so each one reads at a glance
    tint: {
      red: { value: '#ff0000' },
      orange: { value: '#ffa600' },
      yellow: { value: '#ffff00' },
      green: { value: '#00ff00' },
      cyan: { value: '#00ffff' },
      magenta: { value: '#ff00ff' },
      white: { value: '#ffffff' },
      shade: { value: '#584b5b' },
      burning: { value: '#3d7bff' },
    },
    blackAlpha: {
      70: { value: 'rgba(0, 0, 0, 0.7)' },
    },
    transparent: { value: 'transparent' },
  },
  // Named after their pixel value.
  spacing: {
    0: { value: '0' },
    2: { value: '2px' },
    4: { value: '4px' },
    8: { value: '8px' },
    12: { value: '12px' },
    16: { value: '16px' },
    20: { value: '20px' },
    24: { value: '24px' },
    32: { value: '32px' },
    48: { value: '48px' },
    64: { value: '64px' },
  },
  sizes: {
    full: { value: '100%' },
    screen: { value: '100dvh' },
    control: { value: '44px' },
    controlSm: { value: '32px' },
    spinner: { value: '16px' },
    dot: { value: '10px' },
    icon: { value: '20px' },
    panel: { value: '420px' },
    toast: { value: '480px' },
    dialog: { value: '520px' },
    dialogMax: { value: '85dvh' },
    page: { value: '1080px' },
    keySlot: { value: '112px' },
    slider: { value: '200px' },
    numberInput: { value: '96px' },
    seekBar: { value: '80px' },
    sidebar: { value: '300px' },
    avatar: { value: '96px' },
    avatarSm: { value: '32px' },
  },
  aspectRatios: {
    banner: { value: '1920 / 170' },
  },
  radii: {
    sm: { value: '4px' },
    md: { value: '8px' },
    full: { value: '9999px' },
  },
  fonts: {
    body: { value: 'Avenir, "Avenir Next", "Nunito Sans", Helvetica, Arial, sans-serif' },
  },
  fontSizes: {
    sm: { value: '0.875rem' },
    md: { value: '1rem' },
    xl: { value: '1.5rem' },
    '2xl': { value: 'clamp(1.75rem, 4vw, 2.5rem)' },
    hero: { value: 'clamp(3rem, 10vw, 8rem)' },
  },
  fontWeights: {
    normal: { value: '400' },
    bold: { value: '700' },
    black: { value: '900' },
  },
  lineHeights: {
    none: { value: '1' },
    tight: { value: '1.1' },
    normal: { value: '1.5' },
  },
  letterSpacings: {
    tight: { value: '-0.02em' },
    normal: { value: '0' },
    wide: { value: '0.08em' },
  },
  borderWidths: {
    thin: { value: '1px' },
    thick: { value: '2px' },
  },
  opacity: {
    inactive: { value: '0.4' },
    muted: { value: '0.75' },
  },
  durations: {
    fast: { value: '0.15s' },
    normal: { value: '0.3s' },
    spin: { value: '0.8s' },
  },
  easings: {
    default: { value: 'ease' },
  },
  animations: {
    fadeIn: { value: 'fadeIn {durations.normal} {easings.default}' },
    spin: { value: 'spin {durations.spin} linear infinite' },
    slideIn: { value: 'slideIn {durations.normal} {easings.default}' },
  },
  shadows: {
    raised: { value: '0 8px 24px rgba(0, 0, 0, 0.5)' },
  },
  zIndex: {
    raised: { value: '10' },
    overlay: { value: '1000' },
    toast: { value: '1300' },
  },
});
