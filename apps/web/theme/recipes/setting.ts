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
    text: {
      display: 'flex',
      flexDir: 'column',
      gap: 'field',
      flex: '1',
      minW: 'min-content',
    },
    label: { textStyle: 'body.label', _galaxy: { textStyle: 'galaxy.label' } },
    hint: { textStyle: 'body.small', layerStyle: 'muted', _galaxy: { textStyle: 'galaxy.detail' } },
    control: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'field' },
  },
  variants: {
    inline: {
      false: {},
      true: {
        root: { justifyContent: 'flex-start', gap: 'field', py: '0', borderBlockEndWidth: '0' },
        text: { flex: 'none' },
      },
    },
  },
  defaultVariants: { inline: false },
});
