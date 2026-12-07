import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, within } from 'storybook/test';
import type { Friend } from '@blubbio/shared';
import { FRIENDS } from '../../../../../stories/sample-data';
import { storyApp } from '../../../../../stories/story-app';
import { FriendRow } from './friend-row';

const meta: Meta<FriendRow> = {
  title: 'Pages/Channel/Features/Friend row',
  component: FriendRow,
  decorators: [storyApp()],
};
export default meta;

type Story = StoryObj<FriendRow>;

const [solo, room, menus, offline] = FRIENDS.friends as [Friend, Friend, Friend, Friend];

export const PlayingSolo: Story = {
  args: { friend: solo },
  play: async ({ canvasElement }) => {
    const watch = await within(canvasElement).findByRole('link', { name: 'Watch' });
    await expect(watch.getAttribute('href')).toMatch(new RegExp(`/watch/${solo.id}$`));
  },
};
export const PlayingInRoom: Story = {
  args: { friend: room },
  play: async ({ canvasElement }) => {
    const join = await within(canvasElement).findByRole('link', { name: 'Join' });
    await expect(join.getAttribute('href')).toMatch(/\/rooms\/ROOM42$/);
  },
};
export const InRoomBetweenMatches: Story = {
  args: {
    friend: {
      ...room,
      activity: { kind: 'room', roomId: 'ROOM42', roomName: "Gainz's room", playing: false },
    },
  },
};
export const InPrivateRoom: Story = {
  args: {
    friend: {
      ...room,
      activity: { kind: 'room', roomId: null, roomName: "Gainz's room", playing: false },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("In the private room Gainz's room")).toBeVisible();
    await expect(canvas.queryByRole('link', { name: 'Join' })).toBeNull();
  },
};
export const InTheMenus: Story = { args: { friend: menus } };
export const Offline: Story = {
  args: { friend: offline },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('Last online 3 hours ago')).toBeVisible();
  },
};
export const OfflineNeverSeen: Story = {
  args: { friend: { ...offline, activity: { kind: 'offline', lastOnline: null } } },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('Offline')).toBeVisible();
  },
};
