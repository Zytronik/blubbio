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

export const Global: Story = { decorators: loaded };

export const Ranked: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Ranked' }));
    await expect(await canvas.findByRole('button', { name: 'Save ranked' })).toBeDisabled();
    await expect(canvas.getByRole('spinbutton', { name: 'Rows landing at once' })).toBeVisible();
  },
};

export const Sprint: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Sprint' }));
    await expect(await canvas.findByRole('button', { name: 'Save sprint' })).toBeDisabled();
  },
};

export const Highscore: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Highscore' }));
    await expect(await canvas.findByRole('group', { name: 'Score' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save highscore' })).toBeDisabled();
  },
};

export const Survival: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Survival' }));
    await expect(await canvas.findByText('Head starts (ms)')).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Save survival' })).toBeDisabled();
  },
};

export const Changed: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bag = await canvas.findByRole('spinbutton', { name: 'Bag size' });
    await userEvent.clear(bag);
    await userEvent.type(bag, '12');
    await expect(canvas.getByRole('button', { name: 'Save global' })).toBeEnabled();
  },
};

export const OutOfRange: Story = {
  decorators: loaded,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bag = await canvas.findByRole('spinbutton', { name: 'Bag size' });
    await userEvent.clear(bag);
    await userEvent.type(bag, '99');
    await expect(await canvas.findAllByRole('alert')).not.toHaveLength(0);
    await expect(canvas.getByRole('button', { name: 'Save global' })).toBeDisabled();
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

export const Saving: Story = {
  decorators: [
    storyApp({
      session: 'admin',
      api: {
        'GET admin/game-settings': ADMIN_GAME_SETTINGS,
        'PUT admin/game-settings/global': PENDING,
      },
    }),
  ],
  play: async ({ canvas }) => {
    const bag = await canvas.findByRole('spinbutton', { name: 'Bag size' });
    await userEvent.clear(bag);
    await userEvent.type(bag, '12');
    const save = canvas.getByRole('button', { name: 'Save global' });
    await userEvent.click(save);
    await expect(save).toHaveAttribute('aria-busy', 'true');
  },
};
