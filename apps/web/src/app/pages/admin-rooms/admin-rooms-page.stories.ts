import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ADMIN_ROOMS } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AdminRoomsPage } from './admin-rooms-page';

const meta: Meta<AdminRoomsPage> = {
  title: 'Pages/Admin rooms/Page',
  component: AdminRoomsPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<AdminRoomsPage>;

// A public room waiting and a private one playing, with a kicked player.
export const Rooms: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/rooms': ADMIN_ROOMS } })],
};
export const NoRooms: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/rooms': [] } })],
};
export const Loading: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/rooms': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/rooms': new ApiError(500, 'Something went wrong.') },
    }),
  ],
};
