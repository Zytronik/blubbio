import type { RoomPlayer } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { css } from 'styled-system/css';
import { ROOM } from '../../../../../stories/sample-rooms';
import { storyApp } from '../../../../../stories/story-app';
import { SeatMoon } from './seat-moon';

const [ranked, guest] = ROOM.players as [RoomPlayer, RoomPlayer];

const meta: Meta<SeatMoon> = {
  title: 'Pages/Room/Features/Seat moon',
  component: SeatMoon,
  decorators: [storyApp()],
  render: (args) => ({
    props: { ...args, space: css({ w: '[12rem]', h: '[12rem]' }) },
    template: `
      <div data-galaxy>
        <div [class]="space"><app-seat-moon [player]="player" [moonsBefore]="moonsBefore" /></div>
      </div>
    `,
  }),
};
export default meta;

type Story = StoryObj<SeatMoon>;

export const Ranked: Story = { args: { player: ranked } };
export const Unranked: Story = { args: { player: { ...guest, connected: true } } };
export const Reconnecting: Story = { args: { player: { ...ranked, connected: false } } };
export const ChangingSeats: Story = {
  args: { player: ranked, moonsBefore: new Map([[ranked.id, { x: 600, y: 300, size: 40 }]]) },
};
