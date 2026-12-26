import { inject } from '@angular/core';
import { Router } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { PHONE, deviceWith } from '../../../stories/play-device';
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

let router: Router | null = null;

export const Rooms: Story = { decorators: [storyApp({ socket: { 'rooms:watch': ROOMS } })] };
export const NoRooms: Story = { decorators: [storyApp({ socket: { 'rooms:watch': [] } })] };
export const Loading: Story = { decorators: [storyApp()] };
export const OnAPhone: Story = {
  decorators: [storyApp({ socket: { 'rooms:watch': ROOMS } })],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText(/too small to play/);
    await expect(canvas.queryByRole('button', { name: 'Create room' })).toBeNull();
    await expect((await canvas.findAllByRole('button', { name: 'Join' })).length).toBeGreaterThan(
      1,
    );
  },
};
export const NoRoomsOnAPhone: Story = {
  decorators: [storyApp({ socket: { 'rooms:watch': [] } })],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await canvas.findByText('No open rooms. You can join a private one by its code.');
  },
};
export const Creating: Story = {
  decorators: [storyApp({ socket: { 'rooms:watch': ROOMS } })],
  play: async ({ canvas }) => {
    const create = await canvas.findByRole('button', { name: 'Create room' });
    await userEvent.click(create);
    await expect(create).toHaveAttribute('aria-busy', 'true');
  },
};
export const CodeWrong: Story = {
  decorators: [storyApp({ socket: { 'rooms:watch': ROOMS } })],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Room code'), 'abc{Enter}');
    await expect(await canvas.findByText('Room codes have 6 characters.')).toBeInTheDocument();
  },
};
export const JoiningByCode: Story = {
  decorators: [
    storyApp({
      socket: { 'rooms:watch': ROOMS },
      init: (): void => {
        router = inject(Router);
      },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.type(await canvas.findByLabelText('Room code'), 'k47hq2{Enter}');
    await waitFor(() => expect(router?.url).toBe('/rooms/K47HQ2'));
  },
};
