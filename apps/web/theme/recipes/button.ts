import { defineRecipe } from '@pandacss/dev';

export const button = defineRecipe({
  className: 'button',
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'field',
    border: 'none',
    textStyle: 'body.label',
    cursor: 'pointer',
    transitionProperty: 'opacity, transform',
    transitionDuration: 'fast',
    _hover: { opacity: 'muted' },
    _active: { transform: 'scale(0.98)' },
    _disabled: { opacity: 'inactive', cursor: 'not-allowed', _hover: { opacity: 'inactive' } },
  },
  variants: {
    tone: {
      primary: { bg: 'accent.default', color: 'fg.inverted' },
      secondary: { bg: 'bg.raised', color: 'fg.default' },
      // Text only, so it takes the color of what it sits on: a toast's, a dialog's
      ghost: { bg: 'bg.clear', color: 'inherit', _hover: { bg: 'bg.surface' } },
    },
    size: {
      md: { py: '8', px: '24', minH: 'control' },
      sm: { py: '4', px: '16', minH: 'controlSm' },
    },
    block: {
      true: { w: 'full' },
    },
  },
  defaultVariants: { tone: 'primary', size: 'md' },
});
