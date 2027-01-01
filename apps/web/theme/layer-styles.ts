import { defineLayerStyles } from '@pandacss/dev';

const TOO_LITTLE_TO_SEE = '0.02deg';

export const layerStyles = defineLayerStyles({
  muted: {
    value: { color: 'fg.muted' },
  },
  floating: {
    value: { filter: { _firefox: 'brightness(1.001)' }, rotate: { _firefox: TOO_LITTLE_TO_SEE } },
  },
  growsSmoothly: {
    value: { rotate: TOO_LITTLE_TO_SEE },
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
  overLight: {
    value: {
      filter: 'drop-shadow(0 0 2px {colors.sky.ink}) drop-shadow(0 0 5px {colors.sky.ink})',
    },
  },
  overStars: {
    value: { textShadow: '0 0 5px {colors.sky.ink}, 0 0 10px {colors.sky.ink}' },
  },
  planetTitle: {
    value: {
      textShadow: {
        base: 'calc(var(--stage) * 4) calc(var(--stage) * 4) 0 var(--planet)',
        _wide: 'calc(var(--stage) * 8) calc(var(--stage) * 8) 0 var(--planet)',
      },
    },
  },
  planetPop: {
    value: {
      boxShadow: 'calc(var(--stage) * 8) calc(var(--stage) * 8) 0 var(--pop)',
    },
  },
  planetPopIn: {
    value: {
      transform: 'translate(calc(var(--stage) * 4), calc(var(--stage) * 4))',
      boxShadow: 'calc(var(--stage) * 4) calc(var(--stage) * 4) 0 var(--pop)',
    },
  },
  run: {
    value: { background: 'color-mix(in srgb, var(--planet) var(--depth), transparent)' },
  },
  yourRun: {
    value: {
      background: 'color-mix(in srgb, var(--planet) var(--depth), transparent)',
      boxShadow: 'inset 0 0 0 2px var(--planet)',
    },
  },
  holeLight: {
    value: {
      boxShadow: '0 0 calc(var(--stage) * 60) calc(var(--stage) * 30) currentColor',
    },
  },
  bubble: {
    value: {
      backgroundImage:
        'radial-gradient(circle at 30% 28%, {colors.sky.name} 0 9%, transparent 12%)',
    },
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
