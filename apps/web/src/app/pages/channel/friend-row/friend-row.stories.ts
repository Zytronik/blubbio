import type { Meta, StoryObj } from '@storybook/angular-vite';
import type { Friend } from '@blubbio/shared';
import { FRIENDS } from '../../../../stories/sample-data';
import { storyApp } from '../../../../stories/story-app';
import { FriendRow } from './friend-row';

const meta: Meta<FriendRow> = {
  title: 'Pages/Channel/Friend row',
  component: FriendRow,
  decorators: [storyApp()],
};
export default meta;

type Story = StoryObj<FriendRow>;

const [solo, room, menus, offline] = FRIENDS.friends as [Friend, Friend, Friend, Friend];

export const PlayingSolo: Story = { args: { friend: solo } };
export const PlayingInRoom: Story = { args: { friend: room } };
export const InRoomBetweenMatches: Story = {
  args: {
    friend: {
      ...room,
      activity: { kind: 'room', roomId: 'ROOM42', roomName: "Gainz's room", playing: false },
    },
  },
};
export const InTheMenus: Story = { args: { friend: menus } };
export const Offline: Story = { args: { friend: offline } };
