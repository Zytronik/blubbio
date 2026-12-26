import type { Preview } from '@storybook/angular-vite';
import { configure } from 'storybook/test';
import { themes } from 'storybook/theming';
import { MINIMAL_VIEWPORTS } from 'storybook/viewport';
import '../src/styles.css';

configure({ asyncUtilTimeout: 3000 });

const preview: Preview = {
  parameters: {
    layout: 'padded',
    backgrounds: { disable: true },
    docs: { theme: themes.dark },
    controls: { expanded: true },
    viewport: {
      options: {
        ...MINIMAL_VIEWPORTS,
        lowWindow: {
          name: 'Low window',
          type: 'desktop',
          styles: { width: '1024px', height: '600px' },
        },
        phoneSideways: {
          name: 'Phone, sideways',
          type: 'mobile',
          styles: { width: '740px', height: '340px' },
        },
        tabletSideways: {
          name: 'Tablet, sideways',
          type: 'tablet',
          styles: { width: '1024px', height: '768px' },
        },
      },
    },
  },
  tags: ['autodocs'],
};

export default preview;
