import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { MenuMoon } from './menu-moon';

const sky = css({ p: '32', bg: 'bg.canvas' });
const moon = css({ stageW: 48, stageH: 48 });

const meta: Meta<MenuMoon> = {
  title: 'Features/Menu moon',
  component: MenuMoon,
  render: (props) => ({
    props,
    template: `<div data-galaxy class="${sky}"><div class="${moon}"><app-menu-moon [name]="name" /></div></div>`,
  }),
};
export default meta;

type Story = StoryObj<MenuMoon>;

export const Wiki: Story = { args: { name: 'wiki' } };
export const DesktopApp: Story = { args: { name: 'desktopApp' } };
export const PatchNotes: Story = { args: { name: 'patchNotes' } };
export const Roadmap: Story = { args: { name: 'roadmap' } };
export const Channel: Story = { args: { name: 'channel' } };
export const Admin: Story = { args: { name: 'admin' } };
