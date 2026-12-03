import { defineSlotRecipe } from '@pandacss/dev';

export const field = defineSlotRecipe({
  className: 'field',
  slots: ['root', 'label', 'hint', 'error'],
  base: {
    root: { display: 'flex', flexDir: 'column', gap: 'field', minW: '0' },
    label: { textStyle: 'body.label' },
    hint: { textStyle: 'body.small', layerStyle: 'muted' },
    error: { textStyle: 'body.small', color: 'status.error', animation: 'fadeIn' },
  },
});
