import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { ModeTitle } from './mode-title';

const meta: Meta<ModeTitle> = {
  title: 'UI/Mode title',
  component: ModeTitle,
  render: (args) => ({
    props: {
      ...args,
      space: css({ pos: 'relative', stageH: 300 }) + ' ' + PLANET_COLORS[args.name],
    },
    template: `<div data-galaxy [class]="space"><app-mode-title [menu]="menu" [name]="name" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<ModeTitle>;

export const Sprint: Story = { args: { menu: 'Singleplayer', name: 'sprint' } };
export const Highscore: Story = { args: { menu: 'Singleplayer', name: 'highscore' } };
export const Survival: Story = { args: { menu: 'Singleplayer', name: 'survival' } };
export const Rooms: Story = { args: { menu: 'Multiplayer', name: 'rooms' } };
export const Ranked: Story = { args: { menu: 'Multiplayer', name: 'ranked' } };
