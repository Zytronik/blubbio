import { SPRINT_SETTINGS, VERSUS_SETTINGS } from '@blubbio/game';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { RoomGame } from './room-game';
import { storyApp } from '../../../../../stories/story-app';

const meta: Meta<RoomGame> = {
  title: 'Pages/Room/Features/Room game',
  component: RoomGame,
  decorators: [storyApp()],
  args: { game: { mode: 'standard', settings: VERSUS_SETTINGS }, canManage: true },
};
export default meta;

type Story = StoryObj<RoomGame>;

// The host picks the mode, with every setting folded away under it.
export const Host: Story = {};

// A race: no attack table, since nobody sends garbage.
export const SprintRace: Story = {
  args: { game: { mode: 'sprint', settings: SPRINT_SETTINGS } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Game settings'));
    await expect(canvas.getByRole('spinbutton', { name: 'Bubbles to win' })).toBeVisible();
    await expect(canvas.queryByText('Attack')).toBeNull();
  },
};

export const NotHost: Story = { args: { canManage: false } };

// Lobbies may change the colors; out of range, nothing can be used.
export const OutOfRange: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByText('Game settings'));
    const colors = canvas.getByRole('spinbutton', { name: 'Colors' });
    await userEvent.clear(colors);
    await userEvent.type(colors, '9');
    await expect(canvas.getByRole('button', { name: 'Use these settings' })).toBeDisabled();
  },
};
