import { defineTextStyles } from '@pandacss/dev';

export const textStyles = defineTextStyles({
  heading: {
    hero: {
      value: { fontSize: 'hero', lineHeight: 'none', fontWeight: 'black', letterSpacing: 'tight' },
    },
    screen: {
      value: { fontSize: '2xl', lineHeight: 'tight', fontWeight: 'bold' },
    },
    sub: {
      value: { fontSize: 'xl', lineHeight: 'tight', fontWeight: 'bold' },
    },
  },
  body: {
    default: {
      value: { fontSize: 'md', lineHeight: 'normal' },
    },
    small: {
      value: { fontSize: 'sm', lineHeight: 'normal' },
    },
    /** Uppercase labels: tabs, tags, column headers */
    label: {
      value: {
        fontSize: 'sm',
        lineHeight: 'normal',
        fontWeight: 'bold',
        letterSpacing: 'wide',
        textTransform: 'uppercase',
      },
    },
  },
});
