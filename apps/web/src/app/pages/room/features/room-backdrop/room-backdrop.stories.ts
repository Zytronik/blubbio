import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { storyApp } from '../../../../../stories/story-app';
import { RoomBackdrop } from './room-backdrop';

const meta: Meta<RoomBackdrop> = {
  title: 'Pages/Room/Features/Room backdrop',
  component: RoomBackdrop,
  decorators: [storyApp()],
  parameters: { layout: 'fullscreen' },
  render: (args) => ({
    props: {
      ...args,
      stage: css({ pos: 'relative', stageH: 900, overflow: 'clip', bg: 'bg.canvas' }),
    },
    template: `
      <div data-galaxy><main [class]="stage"><app-room-backdrop [planet]="planet" /></main></div>
    `,
  }),
};
export default meta;

type Story = StoryObj<RoomBackdrop>;

export const Versus: Story = { args: { planet: 'ranked' } };
export const Sprint: Story = { args: { planet: 'sprint' } };
export const Highscore: Story = { args: { planet: 'highscore' } };
export const Survival: Story = { args: { planet: 'survival' } };
export const NoRoomYet: Story = { args: { planet: 'rooms' } };
