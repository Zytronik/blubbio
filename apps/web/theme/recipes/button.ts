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
    transitionProperty: 'opacity, transform, background-color, color',
    transitionDuration: 'fast',
    _hover: { opacity: 'muted' },
    _active: { transform: 'scale(0.98)' },
    _disabled: { opacity: 'inactive', cursor: 'not-allowed', _hover: { opacity: 'inactive' } },
    _galaxy: {
      textStyle: 'galaxy.action',
      rounded: 'full',
      textAlign: 'center',
      _hover: { opacity: '1' },
      _active: { transform: 'scale(0.98)' },
      _disabled: { opacity: 'inactive', _hover: { opacity: 'inactive' } },
    },
  },
  variants: {
    tone: {
      primary: {
        bg: 'accent.default',
        color: 'fg.onAccent',
        _galaxy: {
          shadow: 'pop',
          _hover: { transform: 'translate(-2px, -2px)' },
          _disabled: { _hover: { transform: 'none' } },
        },
      },
      secondary: {
        bg: 'bg.raised',
        color: 'fg.default',
        _galaxy: {
          bg: 'bg.clear',
          borderWidth: 'heavy',
          borderStyle: 'solid',
          borderColor: 'fg.default',
          _hover: { bg: 'fg.default', color: 'bg.canvas' },
          _disabled: { _hover: { bg: 'bg.clear', color: 'fg.default' } },
        },
      },
      ghost: { bg: 'bg.clear', color: 'inherit', _hover: { bg: 'bg.surface' } },
    },
    size: {
      md: { py: '8', px: '24', minH: 'control', _galaxy: { minH: 'pill' } },
      sm: { py: '4', px: '16', minH: 'controlSm', _galaxy: { textStyle: 'galaxy.label' } },
    },
    block: {
      true: { w: 'full', _galaxy: { px: '8' } },
    },
  },
  defaultVariants: { tone: 'primary', size: 'md' },
});
