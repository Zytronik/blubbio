import { defineSlotRecipe } from '@pandacss/dev';

export const toast = defineSlotRecipe({
  className: 'toast',
  slots: ['root', 'planet', 'icon', 'content', 'title', 'text'],
  base: {
    root: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '16',
      py: '12',
      ps: '16',
      pe: '8',
      maxW: { base: 'toastSm', xl: 'toast' },
      rounded: 'toast',
      pointerEvents: 'auto',
      animation: 'toast',
    },
    planet: {
      pos: 'relative',
      w: 'toastPlanet',
      h: 'toastPlanet',
      flexShrink: '0',
      alignSelf: 'center',
    },
    icon: {
      pos: 'absolute',
      inset: '0',
      margin: 'auto',
      w: 'iconLg',
      h: 'iconLg',
      fill: 'sky.ink',
    },
    content: { flex: '1', minW: '0', py: '4', overflowWrap: 'anywhere' },
    title: { textStyle: 'galaxy.label', fontSize: 'md' },
    text: { fontSize: 'md', lineHeight: 'normal', color: 'fg.muted' },
  },
  variants: {
    status: {
      success: { root: { shadow: 'toastSuccess' }, planet: { color: 'status.successBg' } },
      error: { root: { shadow: 'toastError' }, planet: { color: 'status.errorBg' } },
    },
  },
  defaultVariants: { status: 'success' },
});
