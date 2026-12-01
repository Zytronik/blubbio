import { defineRecipe } from '@pandacss/dev';

export const link = defineRecipe({
  className: 'link',
  base: { textDecoration: 'underline', cursor: 'pointer' },
  variants: {
    tone: {
      /** Moves between screens: Back, a menu entry */
      nav: { textStyle: 'body.label', _hover: { color: 'accent.default' } },
      /** Inside running text */
      inline: { color: 'accent.default', _hover: { opacity: 'muted' } },
    },
  },
  defaultVariants: { tone: 'nav' },
});
