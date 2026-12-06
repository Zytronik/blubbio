import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ROOMS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { RoomListingPage } from './room-listing-page';

const meta: Meta<RoomListingPage> = {
  title: 'Pages/Room listing/Page',
  component: RoomListingPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<RoomListingPage>;

export const Rooms: Story = { decorators: [storyApp({ socket: { 'rooms:watch': ROOMS } })] };
export const NoRooms: Story = { decorators: [storyApp({ socket: { 'rooms:watch': [] } })] };
export const Loading: Story = { decorators: [storyApp()] };
