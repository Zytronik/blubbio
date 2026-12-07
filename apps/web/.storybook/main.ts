import type { StorybookConfig } from '@storybook/angular-vite';
import pandacss from '@pandacss/dev/postcss';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

const config: StorybookConfig = {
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
      plugins: [
        {
          name: 'markdown-as-text',
          enforce: 'pre',
          transform(code: string, id: string): string | undefined {
            return id.endsWith('.md') ? `export default ${JSON.stringify(code)};` : undefined;
          },
        },
      ],
      optimizeDeps: { exclude: ['@blubbio/shared'] },
    });
  },
};

export default config;

function getAbsolutePath<Name extends string>(value: Name): Name {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`))) as Name;
}
