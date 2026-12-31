import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { MenuWindow } from './menu-window';

const sky = css({ p: '32', bg: 'bg.canvas' });
const wide = css({ stageW: { base: 340, _wide: 760 } });

const meta: Meta<MenuWindow> = {
  title: 'Pages/Download/Features/Menu window',
  component: MenuWindow,
  render: () => ({
    template: `<div data-galaxy class="${sky}"><div class="${wide}"><app-menu-window /></div></div>`,
  }),
};
export default meta;

export const Default: StoryObj<MenuWindow> = {};
