import { defineRecipe } from '@pandacss/dev';

export const link = defineRecipe({
  className: 'link',
  base: { textDecoration: 'underline', cursor: 'pointer' },
  variants: {
    tone: {
      /** Moves between screens: Back, a menu entry */
      nav: { textStyle: 'body.label', _hover: { color: 'accent.default' } },
      /** A player's name: looks like text until hovered */
      name: { textDecoration: 'none', color: 'inherit', _hover: { textDecoration: 'underline' } },
      /** Inside running text */
      inline: { color: 'accent.default', _hover: { opacity: 'muted' } },
    },
  },
  defaultVariants: { tone: 'nav' },
});
