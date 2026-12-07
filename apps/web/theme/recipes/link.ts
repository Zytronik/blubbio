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
  },
  defaultVariants: { tone: 'nav' },
});
