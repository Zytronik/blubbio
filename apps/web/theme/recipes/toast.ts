import { defineSlotRecipe } from '@pandacss/dev';

export const toast = defineSlotRecipe({
  className: 'toast',
  slots: ['root', 'text'],
  base: {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: '12',
      py: '12',
      px: '16',
      maxW: 'toast',
      rounded: 'md',
      shadow: 'raised',
      pointerEvents: 'auto',
      animation: 'slideIn',
    },
    text: { flex: '1', minW: '0', overflowWrap: 'anywhere' },
  },
  variants: {
    status: {
      success: { root: { bg: 'status.successBg', color: 'fg.default' } },
      error: { root: { bg: 'status.errorBg', color: 'fg.default' } },
    },
  },
  defaultVariants: { status: 'success' },
});
