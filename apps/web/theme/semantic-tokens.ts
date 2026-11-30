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
      multiplayer: { value: '{colors.mode.multiplayer}' },
      singleplayer: { value: '{colors.mode.singleplayer}' },
      config: { value: '{colors.mode.config}' },
      sprint: { value: '{colors.mode.sprint}' },
      highscore: { value: '{colors.mode.highscore}' },
      ranked: { value: '{colors.mode.ranked}' },
      rooms: { value: '{colors.mode.rooms}' },
    },
    accent: {
      default: { value: '{colors.mode.singleplayer}' },
    },
    border: {
      subtle: { value: '{colors.gray.800}' },
      strong: { value: '{colors.gray.500}' },
      clear: { value: '{colors.transparent}' },
    },
    status: {
      error: { value: '{colors.red.400}' },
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
