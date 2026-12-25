import { defineRecipe } from '@pandacss/dev';

export const link = defineRecipe({
  className: 'link',
  base: { w: 'fit-content', textDecoration: 'underline', cursor: 'pointer' },
  variants: {
    tone: {
      nav: { textStyle: 'body.label', _hover: { color: 'accent.default' } },
      name: { textDecoration: 'none', color: 'inherit', _hover: { textDecoration: 'underline' } },
      inline: { color: 'accent.default', _hover: { opacity: 'muted' } },
    },
    tapArea: {
      true: {
        pos: 'relative',
        _before: { content: '""', pos: 'absolute', insetY: '-12', insetX: '0' },
      },
    },
  },
  defaultVariants: { tone: 'nav' },
});
