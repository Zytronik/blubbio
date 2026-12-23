import { defineSlotRecipe } from '@pandacss/dev';

export const toast = defineSlotRecipe({
  className: 'toast',
  slots: ['root', 'icon', 'content', 'title'],
  base: {
    root: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12',
      py: '8',
      ps: '16',
      pe: '4',
      maxW: { base: 'toastSm', xl: 'toast' },
      rounded: 'md',
      shadow: 'raised',
      pointerEvents: 'auto',
      animation: 'slideIn',
    },
    icon: { w: 'iconLg', h: 'iconLg', flexShrink: '0', alignSelf: 'center', fill: 'currentColor' },
    content: { flex: '1', minW: '0', py: '4', overflowWrap: 'anywhere' },
    title: { fontWeight: 'bold' },
  },
  variants: {
    status: {
      success: { root: { bg: 'status.successBg', color: 'fg.default' } },
      error: { root: { bg: 'status.errorBg', color: 'fg.default' } },
    },
  },
  defaultVariants: { status: 'success' },
});
