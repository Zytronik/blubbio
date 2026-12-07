import { defineRecipe } from '@pandacss/dev';

export const checkbox = defineRecipe({
  className: 'checkbox',
  base: {
    w: 'spinner',
    h: 'spinner',
    accentColor: 'accent.default',
    cursor: 'pointer',
    _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
  },
});
