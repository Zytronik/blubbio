import { defineConfig } from '@pandacss/dev';
import { globalCss } from './theme/global-css';
import { layerStyles } from './theme/layer-styles';
import { recipes, slotRecipes } from './theme/recipes';
import { semanticTokens } from './theme/semantic-tokens';
import { textStyles } from './theme/text-styles';
import { tokens } from './theme/tokens';

export default defineConfig({
  preflight: true,
  // Templates can't call `css()`, so styles live in the components' .ts files.
  include: ['./src/**/*.ts'],
  outdir: 'styled-system',
  // .js instead of .mjs, which esbuild and TypeScript both resolve without extra config.
  outExtension: 'js',
  // Utilities, patterns and conditions only: every token is ours (`theme/`), none from Panda's preset.
  presets: ['@pandacss/preset-base'],
  globalCss,
  conditions: {
    extend: {
      groupOpen: '.group:is([open]) &',
      groupSelected: '.group:is([data-selected=true]) &',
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
    layerStyles,
    recipes,
    slotRecipes,
    keyframes: {
      fadeIn: {
        from: { opacity: '0' },
        to: { opacity: '1' },
      },
      spin: {
        to: { transform: 'rotate(360deg)' },
      },
      pulse: {
        '50%': { opacity: '0.4' },
      },
      slideIn: {
        from: { opacity: '0', transform: 'translateY(8px)' },
        to: { opacity: '1', transform: 'translateY(0)' },
      },
    },
  },
  // Recipes are often called with dynamic variants, which static extraction can't see.
  staticCss: {
    recipes: '*',
  },
});
