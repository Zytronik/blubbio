import { defineSlotRecipe } from '@pandacss/dev';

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
  variants: {
    inline: {
      false: {},
      // In a toolbar or menu: no row of its own.
      true: {
        root: { justifyContent: 'flex-start', gap: 'field', py: '0', borderBlockEndWidth: '0' },
        text: { flex: 'none' },
      },
    },
  },
  defaultVariants: { inline: false },
});
