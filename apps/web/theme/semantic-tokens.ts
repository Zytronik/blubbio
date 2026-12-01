import { defineSemanticTokens } from '@pandacss/dev';

/** What components use. */
export const semanticTokens = defineSemanticTokens({
  colors: {
    bg: {
      canvas: { value: '{colors.gray.950}' },
      /** Panels and cards */
      surface: { value: '{colors.gray.900}' },
      /** A card inside a panel, a step lighter */
      raised: { value: '{colors.gray.800}' },
      overlay: { value: '{colors.blackAlpha.70}' },
      /** Inputs: darker than the panels they sit on */
      input: { value: '{colors.gray.950}' },
      clear: { value: '{colors.transparent}' },
    },
    fg: {
      default: { value: '{colors.gray.50}' },
      muted: { value: '{colors.gray.300}' },
      subtle: { value: '{colors.gray.500}' },
      /** Text on a light background or the mode colors */
      inverted: { value: '{colors.gray.950}' },
    },
    /** The color of the menu or game mode a screen belongs to */
    mode: {
      multiplayer: { value: '{colors.magenta.500}' },
      singleplayer: { value: '{colors.teal.500}' },
      config: { value: '{colors.yellow.400}' },
      sprint: { value: '{colors.mint.500}' },
      highscore: { value: '{colors.green.500}' },
      ranked: { value: '{colors.crimson.700}' },
      rooms: { value: '{colors.plum.700}' },
    },
    accent: {
      default: { value: '{colors.teal.500}' },
    },
    /** The game's bubbles, in the engine's color order (0 to 6) */
    bubble: {
      red: { value: '{colors.tint.red}' },
      orange: { value: '{colors.tint.orange}' },
      yellow: { value: '{colors.tint.yellow}' },
      green: { value: '{colors.tint.green}' },
      cyan: { value: '{colors.tint.cyan}' },
      blue: { value: '{colors.tint.blue}' },
      magenta: { value: '{colors.tint.magenta}' },
    },
    border: {
      subtle: { value: '{colors.gray.800}' },
      strong: { value: '{colors.gray.500}' },
      clear: { value: '{colors.transparent}' },
    },
    status: {
      /** Error text on dark backgrounds */
      error: { value: '{colors.red.400}' },
      /** Behind white text: error toasts */
      errorBg: { value: '{colors.red.700}' },
      success: { value: '{colors.green.500}' },
    },
  },
  spacing: {
    /** Horizontal page padding */
    gutter: { value: '{spacing.20}' },
    /** A label to its control; the entries of a list */
    field: { value: '{spacing.8}' },
    /** From one control or field to the next */
    stack: { value: '{spacing.16}' },
    /** Between the parts of a screen */
    section: { value: '{spacing.32}' },
  },
});
