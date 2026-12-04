import { defineRecipe } from '@pandacss/dev';

// One entry of a list on a screen: a room, a running game, an account.
export const listItem = defineRecipe({
  className: 'listItem',
  base: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'stack',
    py: '12',
    px: '16',
    bg: 'bg.surface',
    rounded: 'md',
  },
  variants: {
    layout: {
      row: {},
      wrap: { flexWrap: 'wrap' },
      column: { flexDir: 'column', alignItems: 'stretch', justifyContent: 'normal', gap: 'field' },
    },
  },
  defaultVariants: { layout: 'row' },
});
