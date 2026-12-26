import { defineSlotRecipe } from '@pandacss/dev';

export const table = defineSlotRecipe({
  className: 'table',
  slots: ['root', 'head', 'numberHead', 'cell', 'number'],
  base: {
    root: { w: 'full', borderCollapse: 'collapse' },
    head: { py: '8', textAlign: 'start', textStyle: 'body.small', layerStyle: 'muted' },
    numberHead: { py: '8', textAlign: 'end', textStyle: 'body.small', layerStyle: 'muted' },
    cell: { py: '8', textStyle: 'body.default' },
    number: {
      py: '8',
      textAlign: 'end',
      textStyle: 'body.default',
      fontVariantNumeric: 'tabular-nums',
    },
  },
  variants: {
    density: {
      normal: {
        head: { pe: { base: '8', sm: 'stack' }, _last: { pe: '0' } },
        numberHead: { pe: { base: '8', sm: 'stack' }, _last: { pe: '0' } },
        cell: { pe: { base: '8', sm: 'stack' }, _last: { pe: '0' } },
        number: { pe: { base: '8', sm: 'stack' }, _last: { pe: '0' } },
      },
      compact: {
        root: { w: 'auto' },
        head: { px: '4', py: '2' },
        numberHead: { px: '4', py: '2' },
        cell: { px: '4', py: '2', textStyle: 'body.small' },
        number: { px: '4', py: '2', textStyle: 'body.small' },
      },
    },
  },
  defaultVariants: { density: 'normal' },
});
