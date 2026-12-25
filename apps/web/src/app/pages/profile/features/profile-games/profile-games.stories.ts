import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { PROFILE_GAMES } from '../../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { withToaster } from '../../../../../stories/toaster';
import { ProfileGames } from './profile-games';

const meta: Meta<ProfileGames> = {
  title: 'Pages/Profile/Features/Profile games',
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
export const SprintSeasons: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik/games': PROFILE_GAMES } })],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('tab', { name: 'Sprint' }));
    await expect(await canvas.findByRole('combobox', { name: 'Season' })).toBeInTheDocument();
  },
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
export const SeasonsFailed: Story = {
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik/games': PROFILE_GAMES,
        'GET solo/sprint/seasons': new ApiError(500, 'Something went wrong.'),
      },
    }),
    ...withToaster,
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The seasons couldn't load");
    await userEvent.click(await canvas.findByRole('tab', { name: 'Sprint' }));
    await expect(canvas.getByRole('tab', { name: 'Sprint', selected: true })).toBeInTheDocument();
    await expect(await canvas.findByRole('table')).toBeInTheDocument();
  },
};
