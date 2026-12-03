import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ROOMS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
import { RoomListing } from './room-listing';

const meta: Meta<RoomListing> = {
  title: 'Pages/Room listing',
  component: RoomListing,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<RoomListing>;

export const Rooms: Story = { decorators: [storyApp({ socket: { 'rooms:watch': ROOMS } })] };
export const NoRooms: Story = { decorators: [storyApp({ socket: { 'rooms:watch': [] } })] };
export const Loading: Story = { decorators: [storyApp()] };
