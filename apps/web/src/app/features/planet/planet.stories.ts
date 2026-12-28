import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { css } from 'styled-system/css';
import { Planet } from './planet';

const A_TENTH_OF_A_TURN = 9_000;

const moonsStayUpright: Story['play'] = async ({ canvasElement }) => {
  for (const turning of canvasElement.getAnimations({ subtree: true })) {
    if (turning instanceof CSSAnimation && turning.animationName === 'spin') {
      turning.pause();
      turning.currentTime = A_TENTH_OF_A_TURN;
    }
  }
  for (const moon of canvasElement.querySelectorAll('img')) {
    const room = moon.closest('app-planet > div')!;
    const scale = room.getBoundingClientRect().width / (room as HTMLElement).offsetWidth;
    await expect(moon.getBoundingClientRect().width).toBeCloseTo(moon.offsetWidth * scale, 0);
  }
};

const meta: Meta<Planet> = {
  title: 'Features/Planet',
  component: Planet,
  args: { name: 'ranked', picked: false, closeUp: false, underText: false },
  render: (args) => ({
    props: {
      ...args,
      space: css({ bg: 'bg.canvas', p: '64' }),
      size: css({ pos: 'relative', stageW: 120, stageH: 120 }),
    },
    template: `
      <div data-galaxy [class]="space">
        <div [class]="size"><app-planet [name]="name" [picked]="picked" [closeUp]="closeUp" [underText]="underText" /></div>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<Planet>;

export const Ranked: Story = {};
export const RankedPicked: Story = { args: { picked: true } };
export const UnderText: Story = { args: { underText: true } };
export const Rooms: Story = { args: { name: 'rooms' }, play: moonsStayUpright };
export const RoomsPicked: Story = {
  args: { name: 'rooms', picked: true },
  play: moonsStayUpright,
};
export const Configuration: Story = { args: { name: 'config' } };
export const ConfigurationPicked: Story = { args: { name: 'config', picked: true } };
export const Sprint: Story = { args: { name: 'sprint' } };
export const SprintPicked: Story = { args: { name: 'sprint', picked: true } };
export const Highscore: Story = { args: { name: 'highscore' } };
export const HighscorePicked: Story = { args: { name: 'highscore', picked: true } };
export const Survival: Story = { args: { name: 'survival' } };
export const SurvivalPicked: Story = { args: { name: 'survival', picked: true } };
export const SurvivalCloseUp: Story = { args: { name: 'survival', closeUp: true } };
