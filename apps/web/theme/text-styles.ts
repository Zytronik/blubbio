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
  galaxy: {
    wordmark: {
      value: {
        fontFamily: 'display',
        fontSize: { base: 'stageWordmarkSm', _wide: 'stageWordmark' },
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tighter',
      },
    },
    page: {
      value: {
        fontFamily: 'display',
        fontSize: { base: 'stagePageSm', _wide: 'stagePage' },
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tighter',
      },
    },
    mode: {
      value: {
        fontFamily: 'display',
        fontSize: { base: 'stagePageSm', _wide: 'stageMode' },
        lineHeight: 'squeezed',
        fontWeight: 'extrabold',
        letterSpacing: 'tighter',
      },
    },
    title: {
      value: {
        fontFamily: 'display',
        fontSize: 'stageTitle',
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tighter',
      },
    },
    card: {
      value: {
        fontFamily: 'display',
        fontSize: { base: 'stageCardSm', _wide: 'stageCard' },
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tighter',
      },
    },
    heading: {
      value: {
        fontFamily: 'display',
        fontSize: 'stageHeading',
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tight',
      },
    },
    section: {
      value: {
        fontFamily: 'display',
        fontSize: 'stageSection',
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tight',
      },
    },
    planet: {
      value: {
        fontFamily: 'display',
        fontSize: { base: 'stageAction', _wide: 'stagePlanet' },
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'tight',
      },
    },
    action: {
      value: {
        fontFamily: 'display',
        fontSize: 'stageAction',
        lineHeight: 'tight',
        fontWeight: 'extrabold',
        letterSpacing: 'normal',
        textTransform: 'none',
      },
    },
    logo: { value: { fontFamily: 'display', fontWeight: 'extrabold' } },
    roomMode: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'roomMode',
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'wide',
        textTransform: 'uppercase',
      },
    },
    roomName: {
      value: {
        fontFamily: 'display',
        lineHeight: 'tight',
        fontWeight: 'extrabold',
        letterSpacing: 'tight',
      },
    },
    star: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'stageStar',
        lineHeight: 'none',
        fontWeight: 'extrabold',
        letterSpacing: 'wide',
        textTransform: 'uppercase',
      },
    },
    intro: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'stageAction',
        lineHeight: 'normal',
        fontWeight: 'bold',
      },
    },
    lead: { value: { fontFamily: 'galaxy', fontSize: 'stageLead', lineHeight: 'normal' } },
    label: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'stageLabel',
        lineHeight: 'normal',
        fontWeight: 'extrabold',
        letterSpacing: 'normal',
        textTransform: 'none',
      },
    },
    row: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'stageRow',
        lineHeight: 'tight',
        fontWeight: 'extrabold',
      },
    },
    detail: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'stageDetail',
        lineHeight: 'tight',
        fontWeight: 'bold',
      },
    },
    overline: {
      value: {
        fontFamily: 'galaxy',
        fontSize: 'stageLabel',
        lineHeight: 'normal',
        fontWeight: 'extrabold',
        letterSpacing: 'wide',
        textTransform: 'uppercase',
      },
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
