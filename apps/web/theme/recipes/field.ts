import { defineSlotRecipe } from '@pandacss/dev';

const besideLabel = {
  gridRow: '1',
  gridColumn: '2',
  textAlign: 'end',
  lineHeight: 'tight',
  textWrap: 'balance',
} as const;

export const field = defineSlotRecipe({
  className: 'field',
  slots: ['root', 'label', 'hint', 'error'],
  base: {
    root: {
      display: 'flex',
      flexDir: 'column',
      gap: 'field',
      minW: '0',
      _galaxy: { display: 'grid', gridTemplateColumns: 'auto 1fr', alignItems: 'center' },
    },
    label: { textStyle: 'body.label', _galaxy: { textStyle: 'galaxy.label' } },
    hint: { textStyle: 'body.small', layerStyle: 'muted', _galaxy: besideLabel },
    error: {
      textStyle: 'body.small',
      color: 'status.error',
      animation: 'fadeIn',
      _galaxy: { ...besideLabel, fontWeight: 'bold' },
    },
  },
});
