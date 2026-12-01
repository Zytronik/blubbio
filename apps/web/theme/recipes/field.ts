import { defineSlotRecipe } from '@pandacss/dev';

/** A label above its control, with a hint or the control's error below it */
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
