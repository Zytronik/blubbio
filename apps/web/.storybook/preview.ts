import type { Preview } from '@storybook/angular-vite';
import { configure } from 'storybook/test';
import { themes } from 'storybook/theming';
import '../src/styles.css';

configure({ asyncUtilTimeout: 3000 });

const preview: Preview = {
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    docs: { theme: themes.dark },
    controls: { expanded: true },
  },
  tags: ['autodocs'],
};

export default preview;
