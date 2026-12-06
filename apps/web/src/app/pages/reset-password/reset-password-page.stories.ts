import type { Meta, StoryObj } from '@storybook/angular-vite';
import { ApiError, storyApp } from '../../../stories/story-app';
import { ResetPasswordPage } from './reset-password-page';

const meta: Meta<ResetPasswordPage> = {
  title: 'Pages/Reset password/Page',
  component: ResetPasswordPage,
  parameters: { layout: 'fullscreen' },
  args: { token: 'story-token' },
  render: (args) => ({
    props: args,
    template: `<app-reset-password-page [token]="token" />`,
  }),
};
export default meta;

type Story = StoryObj<ResetPasswordPage>;

export const ValidLink: Story = {
  decorators: [
    storyApp({
      session: null,
      api: { 'POST auth/password-reset/check': { username: 'Zytronik' } },
    }),
  ],
};
export const ExpiredLink: Story = {
  decorators: [
    storyApp({
      session: null,
      api: {
        'POST auth/password-reset/check': new ApiError(400, 'This reset link has expired.'),
      },
    }),
  ],
};
export const NoToken: Story = {
  args: { token: undefined },
  decorators: [storyApp({ session: null })],
};
