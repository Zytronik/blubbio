import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { Planet } from './planet';

const meta: Meta<Planet> = {
  title: 'Features/Planet',
  component: Planet,
  args: { name: 'multiplayer', picked: false },
  render: (args) => ({
    props: {
      ...args,
      space: css({ bg: 'bg.canvas', p: '64' }),
      size: css({ pos: 'relative', stageW: 120, stageH: 120 }),
    },
    template: `
      <div data-galaxy [class]="space">
        <div [class]="size"><app-planet [name]="name" [picked]="picked" /></div>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<Planet>;

export const Multiplayer: Story = {};
export const MultiplayerPicked: Story = { args: { picked: true } };
export const Singleplayer: Story = { args: { name: 'singleplayer' } };
export const SingleplayerPicked: Story = { args: { name: 'singleplayer', picked: true } };
export const Configuration: Story = { args: { name: 'config' } };
export const ConfigurationPicked: Story = { args: { name: 'config', picked: true } };
