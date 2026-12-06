import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ACCOUNT } from '../../../../../stories/sample-data';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { ProfileSettings } from './profile-settings';

const meta: Meta<ProfileSettings> = {
  title: 'Pages/Settings/Features/Profile settings',
  component: ProfileSettings,
};
export default meta;

type Story = StoryObj<ProfileSettings>;

export const WithImages: Story = {
  decorators: [storyApp({ api: { 'GET users/me': ACCOUNT } })],
};
export const WithoutImages: Story = {
  decorators: [
    storyApp({ api: { 'GET users/me': { ...ACCOUNT, avatarUrl: null, bannerUrl: null } } }),
  ],
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET users/me': PENDING } })],
};
