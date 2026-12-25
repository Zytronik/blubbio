import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import { ACCOUNT } from '../../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { withToaster } from '../../../../../stories/toaster';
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
export const Failed: Story = {
  decorators: [
    storyApp({ api: { 'GET users/me': new ApiError(500, 'Something went wrong.') } }),
    ...withToaster,
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent("Your profile couldn't load");
  },
};
