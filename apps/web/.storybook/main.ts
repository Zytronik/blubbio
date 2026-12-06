import type { StorybookConfig } from '@storybook/angular-vite';
import pandacss from '@pandacss/dev/postcss';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const config: StorybookConfig = {
  // Only inputs and outputs in the docs' tables, not the components' internals
  framework: {
    name: getAbsolutePath('@storybook/angular-vite'),
    options: { propsTable: 'inputs' },
  },
  stories: ['../src/**/*.mdx', '../src/**/*.stories.ts'],
  addons: [getAbsolutePath('@storybook/addon-docs'), getAbsolutePath('@storybook/addon-vitest')],
  staticDirs: ['../public'],
  async viteFinal(viteConfig) {
    const { mergeConfig } = await import('vite');
    return mergeConfig(viteConfig, {
      resolve: {
        alias: { 'styled-system': fileURLToPath(new URL('../styled-system', import.meta.url)) },
      },
      css: { postcss: { plugins: [pandacss()] } },
      // The app's build loads the changelog as text (`loader` in angular.json); so does this one.
      plugins: [
        {
          name: 'markdown-as-text',
          enforce: 'pre',
          transform(code: string, id: string): string | undefined {
            return id.endsWith('.md') ? `export default ${JSON.stringify(code)};` : undefined;
          },
        },
      ],
      // Not pre-bundled, so a rebuilt shared package is picked up without clearing Vite's cache.
      optimizeDeps: { exclude: ['@blubbio/shared'] },
    });
  },
};

export default config;

// Where a package lives: in the monorepo, npm may hoist it away from apps/web. Typed as the name,
// since the config's types expect the package names.
function getAbsolutePath<Name extends string>(value: Name): Name {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`))) as Name;
}
