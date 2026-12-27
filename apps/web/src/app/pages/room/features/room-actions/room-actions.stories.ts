import { inject } from '@angular/core';
import { type Room, type RoomPlayer, canManageRoom } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, spyOn, userEvent, waitFor } from 'storybook/test';
import { inTheGalaxy } from '../../../../../stories/galaxy';
import { PHONE, deviceWith } from '../../../../../stories/play-device';
import { ROOM } from '../../../../../stories/sample-rooms';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { GameLoader } from '../../../../core/game/game-loader';
import { allowedInRoom } from '../../../../core/rooms/allowed-in-room';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { RoomActions } from './room-actions';

let joined: () => Room | null = () => null;
let canManage = (): boolean => false;

const meta: Meta<RoomActions> = {
  title: 'Pages/Room/Features/Room actions',
  component: RoomActions,
  decorators: inTheGalaxy,
  render: () => ({
    props: { room: (): Room | null => joined(), canManage: (): boolean => canManage() },
    template: `
      @if (room(); as current) {
        <app-room-actions [room]="current" [canManage]="canManage()" />
      }
    `,
  }),
};
export default meta;

type Story = StoryObj<RoomActions>;

const [me, guest, popcorn] = ROOM.players as [RoomPlayer, RoomPlayer, RoomPlayer];
const allReady = ROOM.players.map((player) => ({
  ...player,
  connected: true,
  ready: player.playing,
}));
const nobodyReady = ROOM.players.map((player) => ({ ...player, connected: true, ready: false }));

const inRoom = (
  changes: Partial<Room> = {},
  more: Parameters<typeof storyApp>[0] = {},
): NonNullable<Story['decorators']> => [
  storyApp({
    ...more,
    socket: { 'room:join': { ok: true, room: { ...ROOM, ...changes } }, ...more?.socket },
    init: async () => {
      const rooms = inject(RoomsStore);
      joined = rooms.room;
      canManage = allowedInRoom(canManageRoom);
      await more?.init?.();
      await rooms.join(ROOM.id);
    },
  }),
];

export const NotReady: Story = { decorators: inRoom({ players: nobodyReady }) };
export const EveryoneReady: Story = {
  decorators: inRoom({ players: allReady }),
  play: async ({ canvas }) => {
    await canvas.findByText('Both are ready.');
    await expect(canvas.getByRole('button', { name: 'Start game' })).toBeEnabled();
  },
};
export const NotTheHost: Story = {
  decorators: inRoom({ hostId: guest.id, players: allReady }),
  play: async ({ canvas }) => {
    await canvas.findByText('Waiting for the host to start.');
    await expect(canvas.queryByRole('button', { name: 'Start game' })).toBeNull();
  },
};
export const Alone: Story = {
  decorators: inRoom({ players: [me] }),
  play: async ({ canvas }) => {
    await canvas.findByText('Waiting for a second player.');
    await expect(canvas.getByRole('button', { name: 'Start game' })).toBeDisabled();
  },
};
export const GettingReady: Story = {
  decorators: inRoom(
    { players: nobodyReady },
    { init: () => void spyOn(inject(GameLoader), 'load').mockReturnValue(new Promise(() => {})) },
  ),
  play: async ({ canvas }) => {
    const ready = await canvas.findByRole('button', { name: 'Ready' });
    await waitFor(() => userEvent.click(ready));
    await expect(ready).toHaveAttribute('aria-busy', 'true');
  },
};
export const GameNotLoaded: Story = {
  decorators: inRoom(
    { players: nobodyReady },
    { init: () => void spyOn(inject(GameLoader), 'load').mockRejectedValue(new Error('offline')) },
  ),
  play: async ({ canvas }) => {
    const ready = await canvas.findByRole('button', { name: 'Ready' });
    await waitFor(() => userEvent.click(ready));
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The game couldn't load.");
    await expect(ready).toBeEnabled();
  },
};
export const Starting: Story = {
  decorators: inRoom({ players: allReady }, { socket: { 'room:start': PENDING } }),
  play: async ({ canvas }) => {
    const start = await canvas.findByRole('button', { name: 'Start game' });
    await waitFor(() => userEvent.click(start));
    await expect(start).toHaveAttribute('aria-busy', 'true');
  },
};
export const ChangingSeats: Story = {
  decorators: inRoom({}, { socket: { 'room:play': PENDING } }),
  play: async ({ canvas }) => {
    const watch = await canvas.findByRole('button', { name: 'Watch instead' });
    await waitFor(() => userEvent.click(watch));
    await expect(watch).toHaveAttribute('aria-busy', 'true');
  },
};
export const WatchingWithASeatFree: Story = {
  decorators: inRoom({ hostId: guest.id, players: [guest, { ...me, playing: false }] }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Take a seat' })).toBeEnabled();
  },
};
export const WatchingWithBothSeatsTaken: Story = {
  decorators: inRoom({
    hostId: guest.id,
    players: [guest, { ...popcorn, playing: true }, { ...me, playing: false, ready: false }],
  }),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Take a seat' })).toBeDisabled();
  },
};
export const OnAPhone: Story = {
  decorators: inRoom({ hostId: guest.id, players: [guest, { ...me, playing: false }] }),
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText(/You can watch here/);
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};
export const ReadyOnAnotherDevice: Story = {
  decorators: inRoom({ players: allReady }),
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Watch instead' });
    await expect(canvas.queryByRole('button', { name: 'Not ready' })).toBeNull();
  },
};
