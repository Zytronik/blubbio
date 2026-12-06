import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ADMIN_GAME_SETTINGS } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { AdminSettingsPage } from './admin-settings-page';

const meta: Meta<AdminSettingsPage> = {
  title: 'Pages/Admin settings/Page',
  component: AdminSettingsPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<AdminSettingsPage>;

const loaded = [
  storyApp({ session: 'admin', api: { 'GET admin/game-settings': ADMIN_GAME_SETTINGS } }),
];

export const Sprint: Story = { decorators: loaded };

export const Versus: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Versus' }));
    await expect(
      await canvas.findByRole('button', { name: 'Save versus standard' }),
    ).toBeDisabled();
  },
};

// Each variant has its own settings; the mods one offers mods.
export const HighscoreMods: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Highscore' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Mods' }));
    await expect(await canvas.findByRole('button', { name: 'Save highscore mods' })).toBeDisabled();
  },
};

// The head starts it offers, under the levels; survival has no refill, target or time limit.
export const SurvivalHeadStart: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Survival' }));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Head start' }));
    await expect(
      await canvas.findByRole('button', { name: 'Save survival head start' }),
    ).toBeDisabled();
  },
};

// A sprint change starts a new leaderboard, and saving says so first.
export const Changed: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const columns = await canvas.findByRole('spinbutton', { name: 'Columns' });
    await userEvent.clear(columns);
    await userEvent.type(columns, '10');
    await expect(
      await canvas.findByText('Saving starts a new sprint leaderboard.'),
    ).toBeInTheDocument();
  },
};

export const OutOfRange: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const columns = await canvas.findByRole('spinbutton', { name: 'Columns' });
    await userEvent.clear(columns);
    await userEvent.type(columns, '99');
    await expect(await canvas.findAllByRole('alert')).not.toHaveLength(0);
    await expect(canvas.getByRole('button', { name: 'Save sprint' })).toBeDisabled();
  },
};

export const Loading: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET admin/game-settings': PENDING } })],
};

export const Failed: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: { 'GET admin/game-settings': new ApiError(500, 'Something went wrong.') },
    }),
  ],
};
