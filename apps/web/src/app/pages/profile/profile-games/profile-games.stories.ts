import type { Meta, StoryObj } from '@storybook/angular-vite';
import { PROFILE_GAMES } from '../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../stories/story-app';
import { ProfileGames } from './profile-games';

const meta: Meta<ProfileGames> = {
  title: 'Pages/Profile/Games',
  component: ProfileGames,
  args: { username: 'Zytronik' },
  render: (args) => ({
    props: args,
    template: `<app-profile-games [username]="username" />`,
  }),
};
export default meta;

type Story = StoryObj<ProfileGames>;

export const Games: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik/games': PROFILE_GAMES } })],
};
export const AllShown: Story = {
  decorators: [
    storyApp({
      api: { 'GET profiles/Zytronik/games': { ...PROFILE_GAMES, hasMore: false } },
    }),
  ],
};
export const NoGames: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik/games': { games: [], hasMore: false } } })],
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik/games': PENDING } })],
};
export const Failed: Story = {
  decorators: [
    storyApp({
      api: { 'GET profiles/Zytronik/games': new ApiError(500, 'Something went wrong.') },
    }),
  ],
};
