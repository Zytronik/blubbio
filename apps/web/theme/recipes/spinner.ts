import { defineRecipe } from '@pandacss/dev';

export const spinner = defineRecipe({
  className: 'spinner',
  base: {
    display: 'inline-block',
    flexShrink: '0',
    w: 'spinner',
    h: 'spinner',
    rounded: 'full',
    borderWidth: 'thick',
    borderStyle: 'solid',
    borderColor: 'currentColor',
    borderBlockStartColor: 'transparent',
    animation: 'spin',
  },
});
