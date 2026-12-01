import { defineSlotRecipe } from '@pandacss/dev';

/** One setting: its name and hint on the left, its control on the right (below on narrow screens) */
export const setting = defineSlotRecipe({
  className: 'setting',
  slots: ['root', 'text', 'label', 'hint', 'control'],
  base: {
    root: {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
      py: 'stack',
      borderBlockEndWidth: 'thin',
      borderBlockEndStyle: 'solid',
      borderBlockEndColor: 'border.subtle',
    },
    text: { display: 'flex', flexDir: 'column', gap: 'field', flex: '1', minW: '0' },
    label: { textStyle: 'body.label' },
    hint: { textStyle: 'body.small', layerStyle: 'muted' },
    control: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'field' },
  },
});
