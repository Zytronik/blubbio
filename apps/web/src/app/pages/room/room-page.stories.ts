import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { type MockInstance, expect, spyOn, userEvent, within } from 'storybook/test';
import { MATCH_SNAPSHOT } from '../../../stories/sample-data';
import { ROOM } from '../../../stories/sample-rooms';
import { PHONE, deviceWith } from '../../../stories/play-device';
import { storyApp } from '../../../stories/story-app';
import { SocketService } from '../../core/rooms/socket.service';
import { RoomPage } from './room-page';

const meta: Meta<RoomPage> = {
  title: 'Pages/Room/Page',
  component: RoomPage,
  parameters: { layout: 'fullscreen' },
  args: { roomId: ROOM.id },
  render: (args) => ({
    props: args,
    template: `<app-room-page [roomId]="roomId" />`,
  }),
};
export default meta;

type Story = StoryObj<RoomPage>;

let asked: MockInstance<SocketService['ask']>;

export const Host: Story = {
  decorators: [storyApp({ socket: { 'room:join': { ok: true, room: ROOM } } })],
};
export const OnAPhone: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: { ...ROOM, players: ROOM.players.map((player) => ({ ...player, playing: false })) },
        },
      },
      init: () => {
        asked = spyOn(inject(SocketService), 'ask');
      },
    }),
  ],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText(/too small to play/);
    await expect(canvas.queryByRole('button', { name: 'Play' })).toBeNull();
    await expect(asked).toHaveBeenCalledWith(
      'room:join',
      expect.objectContaining({ watching: true }),
    );
  },
};
export const ReadyOnAnotherDevice: Story = {
  decorators: [
    storyApp({
      socket: { 'room:join': { ok: true, room: ROOM } },
      init: () => {
        asked = spyOn(inject(SocketService), 'ask');
      },
    }),
  ],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Watch instead' });
    await expect(canvas.queryByRole('button', { name: 'Not ready' })).toBeNull();
    await expect(asked).not.toHaveBeenCalledWith('room:play', false);
  },
};
export const AllReady: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: { ...ROOM, players: ROOM.players.map((player) => ({ ...player, ready: true })) },
        },
      },
    }),
  ],
};
export const Starting: Story = {
  ...AllReady,
  play: async ({ canvas }) => {
    const start = await canvas.findByRole('button', { name: /^Start/ });
    await userEvent.click(start);
    await expect(start).toHaveAttribute('aria-busy', 'true');
  },
};
export const AfterAMatch: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: { ...ROOM, series: { playerIds: ['user-1', 'guest-2'], wins: [3, 1], round: 4 } },
        },
      },
    }),
  ],
};
export const Player: Story = {
  decorators: [
    storyApp({ socket: { 'room:join': { ok: true, room: { ...ROOM, hostId: 'user-2' } } } }),
  ],
};
export const Admin: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      socket: { 'room:join': { ok: true, room: { ...ROOM, hostId: 'user-2' } } },
    }),
  ],
};
export const Playing: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': { ok: true, room: { ...ROOM, status: 'playing' } },
        'match:sync': { ok: true, snapshot: MATCH_SNAPSHOT },
        'clock:sync': 0,
      },
    }),
  ],
};
export const Joining: Story = { decorators: [storyApp()] };
export const SpectatingCountdown: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: {
            ...ROOM,
            status: 'playing',
            players: ROOM.players.map((player) => ({ ...player, playing: player.id !== 'user-1' })),
          },
        },
        'match:sync': {
          ok: true,
          snapshot: {
            start: { ...MATCH_SNAPSHOT.start, playerIds: ['guest-2', 'user-5'], startsAt: 3000 },
            inputs: [],
          },
        },
        'clock:sync': 0,
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const counts = await within(canvasElement).findAllByText(/^[1-4]$/, {}, { timeout: 5000 });
    await expect(counts).toHaveLength(2);
  },
};

export const OpponentDropped: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: {
            ...ROOM,
            status: 'playing',
            players: ROOM.players.map((player) =>
              player.id === 'guest-2'
                ? { ...player, connected: false, reconnectBy: 12_000 }
                : player,
            ),
          },
        },
        'match:sync': { ok: true, snapshot: MATCH_SNAPSHOT },
        'clock:sync': 0,
      },
    }),
  ],
};
export const PrivateRoom: Story = {
  decorators: [
    storyApp({
      socket: {
        'room:join': {
          ok: true,
          room: { ...ROOM, settings: { ...ROOM.settings, isPrivate: true } },
        },
      },
    }),
  ],
};
