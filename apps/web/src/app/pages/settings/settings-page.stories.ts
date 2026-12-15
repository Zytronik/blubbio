import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, userEvent, within } from 'storybook/test';
import { ACCOUNT, PASSKEYS } from '../../../stories/sample-data';
import { storyApp } from '../../../stories/story-app';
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
