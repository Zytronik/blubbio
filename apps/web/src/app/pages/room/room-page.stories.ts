import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import { MATCH_SNAPSHOT, ROOM } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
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

// You're ready, the other player isn't yet, and a third one watches.
export const Host: Story = {
  decorators: [storyApp({ socket: { 'room:join': { ok: true, room: ROOM } } })],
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
// After a match of several rounds, with its score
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
// Not the host, but an admin: runs the room all the same.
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
// Watching from the room as the match counts down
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
