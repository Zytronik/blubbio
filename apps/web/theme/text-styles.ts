import { defineTextStyles } from '@pandacss/dev';

export const textStyles = defineTextStyles({
  heading: {
    hero: {
      value: { fontSize: 'hero', lineHeight: 'none', fontWeight: 'black', letterSpacing: 'tight' },
    },
    score: {
      value: { fontSize: '3xl', lineHeight: 'none', fontWeight: 'black' },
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
    plain: {
      value: {
        fontSize: 'md',
        lineHeight: 'normal',
        fontWeight: 'normal',
        letterSpacing: 'normal',
        textTransform: 'none',
      },
    },
    small: {
      value: { fontSize: 'sm', lineHeight: 'normal' },
    },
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
