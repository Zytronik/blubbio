import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PROFILE, PROFILE_GAMES, STANDING } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { ProfilePage } from './profile-page';

const meta: Meta<ProfilePage> = {
  title: 'Pages/Profile/Page',
  component: ProfilePage,
  parameters: { layout: 'fullscreen' },
  args: { username: 'Zytronik' },
  render: (args) => ({
    props: args,
    template: `<app-profile-page [username]="username" />`,
  }),
};
export default meta;

type Story = StoryObj<ProfilePage>;

export const Found: Story = {
  decorators: [
    storyApp({
      api: { 'GET profiles/Zytronik': PROFILE, 'GET profiles/Zytronik/games': PROFILE_GAMES },
    }),
  ],
};
export const Ranked: Story = {
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
        'GET profiles/Zytronik/games': PROFILE_GAMES,
      },
    }),
  ],
};
export const NotFound: Story = {
  args: { username: 'nobody' },
  decorators: [storyApp({ api: { 'GET profiles/nobody': new ApiError(404, 'Not found') } })],
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': new ApiError(500, 'Something went wrong.') } }),
  ],
};
