import { defineSlotRecipe } from '@pandacss/dev';

/** A message at the bottom center, on top of everything */
export const toast = defineSlotRecipe({
  className: 'toast',
  slots: ['root', 'text', 'close'],
  base: {
    root: {
      display: 'flex',
      alignItems: 'center',
      gap: '12',
      py: '12',
      px: '16',
      maxW: 'toast',
      rounded: 'md',
      boxShadow: 'raised',
      pointerEvents: 'auto',
      animation: 'slideIn',
    },
    text: { flex: '1', minW: '0', overflowWrap: 'anywhere' },
    close: {
      bg: 'bg.clear',
      border: 'none',
      color: 'inherit',
      textStyle: 'heading.sub',
      cursor: 'pointer',
      _hover: { opacity: 'muted' },
    },
  },
  variants: {
    status: {
      success: { root: { bg: 'status.success', color: 'fg.inverted' } },
      error: { root: { bg: 'status.errorBg', color: 'fg.default' } },
    },
  },
  defaultVariants: { status: 'success' },
});
