import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, spyOn, userEvent, waitFor } from 'storybook/test';
import { ON_A_PHONE, inTheGalaxy } from '../../../../../stories/galaxy';
import { ROOM } from '../../../../../stories/sample-rooms';
import { storyApp } from '../../../../../stories/story-app';
import { RoomTitle } from './room-title';

const about = { name: ROOM.settings.name, mode: ROOM.game.mode, players: 3, maxPlayers: 4 };

const meta: Meta<RoomTitle> = {
  title: 'Pages/Room/Features/Room title',
  component: RoomTitle,
  decorators: [...inTheGalaxy, storyApp()],
  args: { about, room: ROOM },
};
export default meta;

type Story = StoryObj<RoomTitle>;

export const Joined: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { name: ROOM.settings.name })).toBeInTheDocument();
    await expect(canvas.getByText('host Zytronik')).toBeInTheDocument();
  },
};
export const JoiningStill: Story = {
  args: { room: null },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button', { name: 'Copy invite link' })).toBeNull();
  },
};
export const Private: Story = {
  args: { room: { ...ROOM, settings: { ...ROOM.settings, isPrivate: true } } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/Private code/)).toBeInTheDocument();
  },
};
export const LongName: Story = {
  args: { about: { ...about, name: 'Thirty letters fit in one room' } },
};
export const OnAPhone: Story = { globals: ON_A_PHONE };
export const InviteCopied: Story = {
  play: async ({ canvas }) => {
    const copy = spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await userEvent.click(canvas.getByRole('button', { name: 'Copy invite link' }));
    await waitFor(() => expect(copy).toHaveBeenCalledWith(`${location.origin}/rooms/${ROOM.id}`));
  },
};
