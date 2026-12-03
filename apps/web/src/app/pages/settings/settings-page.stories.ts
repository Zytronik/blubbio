import type { Meta, StoryObj } from '@storybook/angular-vite';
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
// Guests have no profile tab.
export const Guest: Story = { decorators: [storyApp({ session: 'guest' })] };
