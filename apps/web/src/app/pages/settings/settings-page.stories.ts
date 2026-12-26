import { inject } from '@angular/core';
import type { DiscordActivity } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { ACCOUNT, PASSKEYS } from '../../../stories/sample-data';
import { PHONE, TABLET, deviceWith } from '../../../stories/play-device';
import { storyApp } from '../../../stories/story-app';
import { DiscordStatus } from '../../core/desktop/discord-status';
import { ActiveGameService } from '../../core/game/active-game.service';
import { removeStored, writeText } from '../../core/storage/storage';
import { SettingsPage } from './settings-page';

const meta: Meta<SettingsPage> = {
  title: 'Pages/Settings/Page',
  component: SettingsPage,
  parameters: { layout: 'fullscreen' },
};
export default meta;

type Story = StoryObj<SettingsPage>;

export const Registered: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByText('Shoot');
    await expect(within(canvasElement).queryByText('Devtools')).toBeNull();
  },
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const OnAPhone: Story = {
  decorators: [storyApp({ session: 'guest' })],
  beforeEach: () => deviceWith(PHONE),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('tab', { name: 'Audio' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(canvas.queryByRole('tab', { name: 'Controls' })).toBeNull();
    await expect(canvas.queryByRole('application', { name: 'Practice board' })).toBeNull();
  },
};
export const TabletThatGetsAKeyboard: Story = {
  decorators: [storyApp({ session: 'guest' })],
  beforeEach: () => deviceWith(TABLET),
  play: async ({ canvas }) => {
    const audio = await canvas.findByRole('tab', { name: 'Audio' });
    await userEvent.keyboard('a');
    await canvas.findByRole('tab', { name: 'Controls' });
    await expect(audio).toHaveAttribute('aria-selected', 'true');
  },
};
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText('Devtools')).toBeInTheDocument();
  },
};
export const RegisteredProfile: Story = {
  decorators: [
    storyApp({
      session: 'user',
      api: { 'GET users/me': ACCOUNT, 'GET users/me/passkeys': PASSKEYS },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Profile' }));
    await expect(await canvas.findByLabelText('Friends coming online')).toBeChecked();
    await expect(await canvas.findByText('MacBook')).toBeInTheDocument();
    await expect(canvas.queryByRole('application', { name: 'Practice board' })).toBeNull();
  },
};
export const Handling: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Handling' }));
    await expect(await canvas.findByText('Aim speed')).toBeInTheDocument();
    await expect(canvas.getByRole('application', { name: 'Practice board' })).toBeInTheDocument();
  },
};
export const Audio: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Audio' }));
    await expect(await canvas.findByText('Music')).toBeInTheDocument();
  },
};
export const Bubbles: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Bubbles' }));
    const own = await canvas.findByLabelText('Own colors');
    await expect(own).not.toBeChecked();
    await expect(await canvas.findByLabelText('Hue')).toBeDisabled();
    await userEvent.click(own);
    const hue = await canvas.findByLabelText('Hue');
    await expect(hue).toBeEnabled();
    await fireEvent.input(hue, { target: { value: '202' } });
    await userEvent.click(own);
    await userEvent.click(own);
    await expect(await canvas.findByText('202°')).toBeInTheDocument();
  },
};

const shownOnDiscord: (DiscordActivity | null)[] = [];

function openDesktopApp(): () => void {
  shownOnDiscord.length = 0;
  window.blubbioDiscord = (_applicationId, activity): void => void shownOnDiscord.push(activity);
  return (): void => {
    delete window.blubbioDiscord;
    removeStored('blubbio.hiddenFromDiscord');
  };
}

const playingInDesktopApp = storyApp({
  session: 'guest',
  init: (): void => {
    inject(DiscordStatus);
    inject(ActiveGameService).start('sprint');
  },
});

export const ShownOnDiscord: Story = {
  beforeEach: openDesktopApp,
  decorators: [playingInDesktopApp],
  play: async ({ canvas }) => {
    await waitFor(() => expect(shownOnDiscord.at(-1)?.details).toBe('Playing Sprint'));
    await userEvent.click(await canvas.findByRole('tab', { name: 'Profile' }));
    const show = await canvas.findByLabelText('Show on Discord');
    await expect(show).toBeChecked();
    await userEvent.click(show);
    await waitFor(() => expect(shownOnDiscord.at(-1)).toBeNull());
  },
};

export const HiddenFromDiscord: Story = {
  beforeEach: () => {
    writeText('blubbio.hiddenFromDiscord', 'yes');
    return openDesktopApp();
  },
  decorators: [playingInDesktopApp],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('tab', { name: 'Profile' }));
    await expect(await canvas.findByLabelText('Show on Discord')).not.toBeChecked();
    await waitFor(() => expect(shownOnDiscord).toEqual([null]));
  },
};
