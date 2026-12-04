import type { Meta, StoryObj } from '@storybook/angular-vite';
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

export const Host: Story = {
  decorators: [storyApp({ socket: { 'room:join': { ok: true, room: ROOM } } })],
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
