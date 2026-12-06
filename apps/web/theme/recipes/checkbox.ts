import { defineRecipe } from '@pandacss/dev';

// The box of every checkbox, labelled (`<app-checkbox-field>`) or in a table cell.
export const checkbox = defineRecipe({
  className: 'checkbox',
  base: {
    w: 'spinner',
    h: 'spinner',
    accentColor: 'accent.default',
    cursor: 'pointer',
    _disabled: { cursor: 'not-allowed' },
  },
});
