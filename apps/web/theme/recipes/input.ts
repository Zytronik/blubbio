import { defineRecipe } from '@pandacss/dev';

export const input = defineRecipe({
  className: 'input',
  base: {
    w: 'full',
    h: 'control',
    px: '12',
    py: '8',
    bg: 'bg.input',
    color: 'fg.default',
    borderWidth: 'thin',
    borderStyle: 'solid',
    borderColor: 'border.subtle',
    rounded: 'sm',
    transitionProperty: 'border-color',
    transitionDuration: 'fast',
    _hover: { borderColor: 'border.strong' },
    _focusVisible: { borderColor: 'accent.default', outline: 'none' },
    _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
    _placeholder: { color: 'fg.subtle' },
    '&[aria-invalid=true]': { borderColor: 'status.error' },
  },
  variants: {
    width: { full: {}, number: { w: 'numberInput' }, auto: { w: 'auto' } },
  },
  defaultVariants: { width: 'full' },
});
