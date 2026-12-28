import { defineConfig } from '@pandacss/dev';
import { globalCss } from './theme/global-css';
import { animationStyles } from './theme/animation-styles';
import { layerStyles } from './theme/layer-styles';
import { recipes, slotRecipes } from './theme/recipes';
import { SCREEN_LIMITS, WIDE_SCREEN } from './theme/screens';
import { semanticTokens } from './theme/semantic-tokens';
import { textStyles } from './theme/text-styles';
import { tokens } from './theme/tokens';

const onStage =
  (property: string) =>
  (units: number): Record<string, string> => ({ [property]: `calc(var(--stage) * ${units})` });

export default defineConfig({
  preflight: true,
  include: ['./src/**/*.ts'],
  outdir: 'styled-system',
  outExtension: 'js',
  presets: ['@pandacss/preset-base'],
  globalCss,
  conditions: {
    extend: {
      galaxy: '[data-galaxy] &',
      flyingBack: '.flying-back &',
      paper: '[data-paper] &',
      wide: `@media ${WIDE_SCREEN}`,
      short: `@media ${WIDE_SCREEN} and (max-height: ${SCREEN_LIMITS.shortHeight}px)`,
      sideways: `@media (min-width: ${SCREEN_LIMITS.sidewaysWidth}px) and (orientation: landscape)`,
      low: `@media (max-height: ${SCREEN_LIMITS.lowHeight}px)`,
      tall: `@media (min-height: ${SCREEN_LIMITS.lowHeight + 1}px)`,
      roomyList: '@container (min-width: 480px)',
      touch: '@media (hover: none)',
      firefox: '@supports (-moz-appearance: none)',
      groupOpen: '.group:is([open]) &',
      groupSelected: '.group:is([data-selected=true]) &',
    },
  },
  utilities: {
    extend: {
      stageX: { className: 'stage-x', values: { type: 'number' }, transform: onStage('left') },
      stageY: { className: 'stage-y', values: { type: 'number' }, transform: onStage('top') },
      stageW: { className: 'stage-w', values: { type: 'number' }, transform: onStage('width') },
      stageColumnGap: {
        className: 'stage-column-gap',
        values: { type: 'number' },
        transform: onStage('columnGap'),
      },
      stageGap: { className: 'stage-gap', values: { type: 'number' }, transform: onStage('gap') },
      stagePt: {
        className: 'stage-pt',
        values: { type: 'number' },
        transform: onStage('paddingBlockStart'),
      },
      stagePb: {
        className: 'stage-pb',
        values: { type: 'number' },
        transform: onStage('paddingBlockEnd'),
      },
      stagePs: {
        className: 'stage-ps',
        values: { type: 'number' },
        transform: onStage('paddingInlineStart'),
      },
      stagePe: {
        className: 'stage-pe',
        values: { type: 'number' },
        transform: onStage('paddingInlineEnd'),
      },
      after: {
        className: 'after',
        values: { type: 'number' },
        transform: (ms: number): Record<string, string> => ({ '--after': `${ms}ms` }),
      },
      stageH: { className: 'stage-h', values: { type: 'number' }, transform: onStage('height') },
    },
  },
  theme: {
    breakpoints: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    tokens,
    semanticTokens,
    textStyles,
    animationStyles,
    layerStyles,
    recipes,
    slotRecipes,
    keyframes: {
      fadeIn: { from: { opacity: '0' } },
      spin: {
        to: { transform: 'rotate(360deg)' },
      },
      slideIn: {
        from: { opacity: '0', transform: 'translateY(8px)' },
        to: { opacity: '1', transform: 'translateY(0)' },
      },
      toastIn: { from: { opacity: '0', translate: '0 24px', scale: '0.9' } },
      rise: { from: { opacity: '0', translate: '0 24px' } },
      ascend: { from: { translate: '0 12%' } },
      pop: { from: { opacity: '0', scale: '0.8' } },
      untouchable: { '0%, 99%': { pointerEvents: 'none' } },
      glideIn: { from: { opacity: '0', translate: '48px 0' } },
      glideRight: { from: { opacity: '0', translate: '-48px 0' } },
      ring: {
        '20%': { rotate: '16deg' },
        '45%': { rotate: '-12deg' },
        '70%': { rotate: '7deg' },
        '88%': { rotate: '-3deg' },
      },
      signal: { from: { opacity: '0.8' }, to: { opacity: '0', scale: '1.9' } },
      pulse: { '50%': { scale: '1.18' } },
      float: { '50%': { translate: 'var(--float-to)' } },
      tilt: { '50%': { rotate: 'var(--float-tilt)' } },
      twinkle: { '0%, 100%': { opacity: '1' }, '50%': { opacity: '0.35' } },
      panelIn: { from: { scale: '0.92' } },
      fadeOut: { to: { opacity: '0' } },
      fromLeft: { from: { opacity: '0', translate: '-120% 0' } },
      fromRight: { from: { opacity: '0', translate: '120% 0' } },
      toLeft: { to: { opacity: '0', translate: '-120% 0' } },
      toRight: { to: { opacity: '0', translate: '120% 0' } },
      flyOut: {
        from: {
          opacity: '0',
          translate: 'var(--from)',
          scale: 'var(--from-scale)',
        },
        '30%': { opacity: '1' },
      },
      flyBack: {
        '30%': { opacity: '1' },
        to: { opacity: '1', translate: 'var(--from)', scale: 'var(--from-scale)' },
      },
      fadeOutLast: { '75%': { opacity: '1' }, to: { opacity: '0' } },
      sweepIn: {
        from: {
          opacity: '0',
          scale: '0.8',
          translate: 'calc(var(--way) * var(--stage) * 420) 0',
        },
      },
      sweepOut: {
        to: { opacity: '0', transform: 'translateX(calc(var(--way) * var(--stage) * -420))' },
      },
      clash: {
        from: {
          opacity: '0',
          translate: 'calc(var(--way) * var(--stage) * 110) 0',
          animationTimingFunction: 'cubic-bezier(0.6, 0, 0.9, 0.5)',
        },
        '50%': { opacity: '1', translate: '0 0', scale: '1.15' },
        '68%': { translate: 'calc(var(--way) * var(--stage) * 9) 0', scale: '0.96' },
      },
      flyPast: { to: { opacity: '0', scale: '1.2' } },
    },
  },
  staticCss: {
    recipes: '*',
  },
});
