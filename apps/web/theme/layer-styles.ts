import { defineLayerStyles } from '@pandacss/dev';

export const layerStyles = defineLayerStyles({
  muted: {
    value: { color: 'fg.muted' },
  },
  backdrop: {
    value: { bg: 'bg.overlay' },
  },
  focusRing: {
    value: {
      outlineWidth: 'thick',
      outlineStyle: 'solid',
      outlineColor: 'accent.focus',
      outlineOffset: '2px',
    },
  },
  planetCard: {
    value: { boxShadow: '{sizes.hardShadow} {sizes.hardShadow} 0 var(--planet)' },
  },
  planetTitle: {
    value: { textShadow: 'calc(var(--stage) * 8) calc(var(--stage) * 8) 0 var(--planet)' },
  },
  planetRing: {
    value: {
      boxShadow:
        '0 0 0 calc({sizes.hardShadow} * 0.625) {colors.bg.canvas}, 0 0 0 {sizes.hardShadow} var(--planet)',
    },
  },
  farStars: {
    value: {
      backgroundImage:
        'radial-gradient(1.6px 1.6px at 23px 41px, {colors.sky.star}, transparent 70%), radial-gradient(1px 1px at 141px 97px, {colors.sky.star}, transparent 70%), radial-gradient(1px 1px at 199px 21px, {colors.sky.star}, transparent 70%)',
      backgroundSize: '230px 190px',
    },
  },
  nearStars: {
    value: {
      backgroundImage:
        'radial-gradient(2.2px 2.2px at 87px 163px, {colors.sky.name}, transparent 70%), radial-gradient(1.8px 1.8px at 230px 60px, {colors.sky.star}, transparent 70%)',
      backgroundSize: '310px 270px',
    },
  },
  sparks: {
    value: {
      backgroundImage:
        'radial-gradient(1.6px 1.6px at 170px 140px, {colors.sky.spark}, transparent 70%), radial-gradient(2px 2px at 60px 220px, {colors.sky.star}, transparent 70%)',
      backgroundSize: '290px 250px',
    },
  },
});
