import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { ACCOUNT } from '../../../stories/sample-data';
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
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
export const RegisteredProfile: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Profile' }));
    await expect(await canvas.findByLabelText('Friends coming online')).toBeChecked();
  },
};
export const Handling: Story = {
  decorators: [storyApp({ session: 'user', api: { 'GET users/me': ACCOUNT } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Handling' }));
    await expect(await canvas.findByText('Aim speed')).toBeInTheDocument();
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
