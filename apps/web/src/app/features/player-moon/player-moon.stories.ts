import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { PlayerMoon } from './player-moon';

const meta: Meta<PlayerMoon> = {
  title: 'Features/Player moon',
  component: PlayerMoon,
  render: (args) => ({
    props: { ...args, space: css({ w: 'control', h: 'control' }) },
    template: `<div data-galaxy [class]="space"><app-player-moon [rank]="rank" [underText]="underText" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<PlayerMoon>;

export const E: Story = { args: { rank: 'e_minus' } };
export const D: Story = { args: { rank: 'd_minus' } };
export const C: Story = { args: { rank: 'c_minus' } };
export const B: Story = { args: { rank: 'b_minus' } };
export const A: Story = { args: { rank: 'a_minus' } };
export const S: Story = { args: { rank: 's_minus' } };
export const W: Story = { args: { rank: 'w_minus' } };
export const P: Story = { args: { rank: 'p_minus' } };
export const UnrankedOrGuest: Story = { args: { rank: null } };
export const UnderText: Story = { args: { rank: 'a_minus', underText: true } };
export const UnrankedUnderText: Story = { args: { rank: null, underText: true } };
