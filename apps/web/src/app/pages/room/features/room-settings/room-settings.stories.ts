import { inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { type MockInstance, expect, fn, spyOn, userEvent, waitFor } from 'storybook/test';
import { onPaper } from '../../../../../stories/galaxy';
import { ROOM } from '../../../../../stories/sample-rooms';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { SocketService } from '../../../../core/rooms/socket.service';
import { RoomSettings } from './room-settings';

const REFUSED = { ok: false, error: 'Settings can only change between games.' } as const;

let answer: unknown = PENDING;
let asked: MockInstance<SocketService['ask']>;

const meta: Meta<RoomSettings> = {
  title: 'Pages/Room/Features/Room settings',
  component: RoomSettings,
  decorators: [
    ...onPaper,
    storyApp({
      socket: { 'room:settings': (): unknown => answer, 'room:mode': (): unknown => answer },
      init: () => void (asked = spyOn(inject(SocketService), 'ask')),
    }),
  ],
  beforeEach: () => void (answer = PENDING),
  args: { room: ROOM, canManage: true, gameOpened: fn() },
};
export default meta;

type Story = StoryObj<RoomSettings>;

export const Host: Story = {
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Game settings' }));
    await expect(args.gameOpened).toHaveBeenCalledOnce();
  },
};
export const NotTheHost: Story = {
  args: { canManage: false },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.queryByRole('textbox')).toBeNull();
  },
};
export const SwitchingTheMode: Story = {
  play: async ({ canvas }) => {
    const sprint = canvas.getByRole('button', { name: 'Sprint' });
    await userEvent.click(sprint);
    await expect(sprint).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('button', { name: 'Survival' })).toBeDisabled();
  },
};
export const SavingASetting: Story = {
  play: async ({ canvas }) => {
    const box = canvas.getByRole('checkbox', { name: 'Private room' });
    await userEvent.click(box);
    await expect(box).toHaveAttribute('aria-busy', 'true');
  },
};
export const NoSmallerThanItsPlayers: Story = {
  args: {
    room: { ...ROOM, settings: { ...ROOM.settings, maxPlayers: ROOM.players.length } },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Room size: one less' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Room size: one more' })).toBeEnabled();
  },
};
export const SavingTheName: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Room name' });
    await userEvent.type(name, ' 2{Enter}');
    await waitFor(() => expect(name).toHaveAttribute('aria-busy', 'true'));
  },
};
export const ChangesOnlyWhatWasChanged: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByRole('textbox', { name: 'Room name' }), ' 2{Enter}');
    await userEvent.click(canvas.getByRole('checkbox', { name: 'Private room' }));
    await waitFor(() =>
      expect(asked.mock.calls).toEqual([
        ['room:settings', { name: `${ROOM.settings.name} 2` }],
        ['room:settings', { isPrivate: !ROOM.settings.isPrivate }],
      ]),
    );
  },
};
export const SavingTwoAtOnce: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Room name' });
    const box = canvas.getByRole('checkbox', { name: 'Private room' });
    await userEvent.type(name, ' 2{Enter}');
    answer = { ok: true, room: ROOM };
    await userEvent.click(box);
    await waitFor(() => expect(box).not.toHaveAttribute('aria-busy', 'true'));
    await expect(name).toHaveAttribute('aria-busy', 'true');
  },
};
export const EmptyName: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Room name' });
    await userEvent.clear(name);
    await userEvent.type(name, '{Enter}');
    await waitFor(() => expect(name).toHaveAttribute('aria-invalid', 'true'));
  },
};
export const NameRefused: Story = {
  beforeEach: () => void (answer = REFUSED),
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Room name' });
    await userEvent.type(name, ' 2{Enter}');
    await waitFor(() => expect(name).toHaveValue(ROOM.settings.name));
  },
};
export const EscapeDropsTheName: Story = {
  play: async ({ canvas }) => {
    const name = canvas.getByRole('textbox', { name: 'Room name' });
    await userEvent.type(name, ' 2{Escape}');
    await expect(name).toHaveValue(ROOM.settings.name);
  },
};
