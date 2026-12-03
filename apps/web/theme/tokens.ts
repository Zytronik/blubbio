import { defineTokens } from '@pandacss/dev';

/**
 * Raw values. Components never use these directly but the semantic tokens built from them
 * (`semantic-tokens.ts`).
 */
export const tokens = defineTokens({
  colors: {
    /** The old site's menu and game mode colors, used as `mode.*` (`semantic-tokens.ts`) */
    magenta: { 500: { value: '#da0063' } },
    teal: { 500: { value: '#0ca789' } },
    yellow: { 400: { value: '#fac710' } },
    mint: { 500: { value: '#1db39d' } },
    green: { 500: { value: '#11b287' } },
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
    /** v2's bubble tints, used as `bubble.*` */
    tint: {
      red: { value: '#ff0000' },
      orange: { value: '#ffa600' },
      yellow: { value: '#ffff00' },
      green: { value: '#00ff00' },
      cyan: { value: '#00ffff' },
      blue: { value: '#0000ff' },
      magenta: { value: '#ff00ff' },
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
    /** The welcome and reset forms */
    panel: { value: '420px' },
    toast: { value: '480px' },
    dialog: { value: '520px' },
    /** A dialog's height, so its own content scrolls */
    dialogMax: { value: '85dvh' },
    /** The settings screen */
    settings: { value: '760px' },
    /** A key binding's button, wide enough for "Right Shift" */
    keySlot: { value: '112px' },
    slider: { value: '200px' },
    avatar: { value: '96px' },
    avatarSm: { value: '56px' },
    /** The profile card shown on hovering a name */
    profilePreview: { value: '320px' },
  },
  aspectRatios: {
    /** The remake's profile banner, 1920 × 170 */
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
    lg: { value: '1.125rem' },
    xl: { value: '1.5rem' },
    '2xl': { value: 'clamp(1.75rem, 4vw, 2.5rem)' },
    hero: { value: 'clamp(3rem, 10vw, 8rem)' },
  },
  fontWeights: {
    light: { value: '300' },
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
    none: { value: '0' },
    thin: { value: '1px' },
    thick: { value: '2px' },
  },
  opacity: {
    hidden: { value: '0' },
    inactive: { value: '0.4' },
    muted: { value: '0.75' },
    full: { value: '1' },
  },
  durations: {
    fast: { value: '0.15s' },
    normal: { value: '0.3s' },
    spin: { value: '0.8s' },
    pulse: { value: '1.5s' },
  },
  easings: {
    default: { value: 'ease' },
  },
  animations: {
    fadeIn: { value: 'fadeIn {durations.normal} {easings.default}' },
    spin: { value: 'spin {durations.spin} linear infinite' },
    pulse: { value: 'pulse {durations.pulse} {easings.default} infinite' },
    slideIn: { value: 'slideIn {durations.normal} {easings.default}' },
  },
  shadows: {
    raised: { value: '0 8px 24px rgba(0, 0, 0, 0.5)' },
  },
  zIndex: {
    background: { value: '-1' },
    raised: { value: '10' },
    overlay: { value: '1000' },
    toast: { value: '1300' },
  },
});
