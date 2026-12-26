import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { Planet } from './planet';

const meta: Meta<Planet> = {
  title: 'Features/Planet',
  component: Planet,
  args: { name: 'multiplayer', picked: false, closeUp: false },
  render: (args) => ({
    props: {
      ...args,
      space: css({ bg: 'bg.canvas', p: '64' }),
      size: css({ pos: 'relative', stageW: 120, stageH: 120 }),
    },
    template: `
      <div data-galaxy [class]="space">
        <div [class]="size"><app-planet [name]="name" [picked]="picked" [closeUp]="closeUp" /></div>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<Planet>;

export const Multiplayer: Story = {};
export const MultiplayerPicked: Story = { args: { picked: true } };
export const Configuration: Story = { args: { name: 'config' } };
export const ConfigurationPicked: Story = { args: { name: 'config', picked: true } };
export const Sprint: Story = { args: { name: 'sprint' } };
export const SprintPicked: Story = { args: { name: 'sprint', picked: true } };
export const Highscore: Story = { args: { name: 'highscore' } };
export const HighscorePicked: Story = { args: { name: 'highscore', picked: true } };
export const Survival: Story = { args: { name: 'survival' } };
export const SurvivalPicked: Story = { args: { name: 'survival', picked: true } };
export const SurvivalCloseUp: Story = { args: { name: 'survival', closeUp: true } };
