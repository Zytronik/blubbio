import { defineSemanticTokens } from '@pandacss/dev';

export const semanticTokens = defineSemanticTokens({
  colors: {
    bg: {
      canvas: { value: '{colors.gray.950}' },
      surface: { value: '{colors.gray.900}' },
      raised: { value: '{colors.gray.800}' },
      overlay: { value: '{colors.blackAlpha.70}' },
      input: { value: '{colors.gray.950}' },
      clear: { value: '{colors.transparent}' },
    },
    fg: {
      default: { value: '{colors.gray.50}' },
      muted: { value: '{colors.gray.300}' },
      subtle: { value: '{colors.gray.500}' },
      inverted: { value: '{colors.gray.950}' },
    },
    mode: {
      multiplayer: { value: '{colors.magenta.500}' },
      singleplayer: { value: '{colors.teal.500}' },
      config: { value: '{colors.yellow.400}' },
      sprint: { value: '{colors.mint.500}' },
      highscore: { value: '{colors.green.500}' },
      survival: { value: '{colors.orange.500}' },
      ranked: { value: '{colors.crimson.700}' },
      rooms: { value: '{colors.plum.700}' },
    },
    // Each letter of the ranks, E (worst) to P (best)
    rank: {
      e: { value: '{colors.gray.500}' },
      d: { value: '{colors.green.500}' },
      c: { value: '{colors.teal.500}' },
      b: { value: '{colors.yellow.400}' },
      a: { value: '{colors.orange.500}' },
      s: { value: '{colors.red.400}' },
      w: { value: '{colors.magenta.500}' },
      p: { value: '{colors.tint.cyan}' },
    },
    accent: {
      default: { value: '{colors.teal.500}' },
    },
    // The replay graph's two readings
    graph: {
      shots: { value: '{colors.teal.500}' },
      cleared: { value: '{colors.yellow.400}' },
    },
    bubble: {
      red: { value: '{colors.tint.red}' },
      orange: { value: '{colors.tint.orange}' },
      yellow: { value: '{colors.tint.yellow}' },
      green: { value: '{colors.tint.green}' },
      cyan: { value: '{colors.tint.cyan}' },
      magenta: { value: '{colors.tint.magenta}' },
      white: { value: '{colors.tint.white}' },
      // Every bubble's rim and shine, and the shade at its bottom left
      rim: { value: '{colors.gray.50}' },
      shade: { value: '{colors.tint.shade}' },
      // The ring of a burning bubble, in no bubble's color
      burning: { value: '{colors.tint.burning}' },
    },
    border: {
      subtle: { value: '{colors.gray.800}' },
      strong: { value: '{colors.gray.500}' },
      clear: { value: '{colors.transparent}' },
    },
    status: {
      error: { value: '{colors.red.400}' },
      errorBg: { value: '{colors.red.700}' },
      success: { value: '{colors.green.500}' },
      successBg: { value: '{colors.green.700}' },
      warning: { value: '{colors.yellow.400}' },
    },
  },
  spacing: {
    gutter: { value: '{spacing.20}' },
    field: { value: '{spacing.8}' },
    stack: { value: '{spacing.16}' },
    section: { value: '{spacing.32}' },
  },
});
