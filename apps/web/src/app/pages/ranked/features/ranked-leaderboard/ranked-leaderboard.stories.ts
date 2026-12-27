import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, within } from 'storybook/test';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import { onPaper } from '../../../../../stories/galaxy';
import {
  RANKED_BELOW_THE_LIST,
  RANKED_FULL_LEADERBOARD,
  RANKED_LEADERBOARD,
  SESSIONS,
  STANDING,
} from '../../../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { RankedLeaderboard } from './ranked-leaderboard';

const BOARD = 'GET ranked/leaderboard';
const NATIONAL = `${BOARD}?scope=national`;

const meta: Meta<RankedLeaderboard> = {
  title: 'Pages/Ranked/Features/Ranked leaderboard',
  component: RankedLeaderboard,
  decorators: onPaper,
};
export default meta;

type Story = StoryObj<RankedLeaderboard>;

async function chooseNational(canvas: ReturnType<typeof within>): Promise<void> {
  await userEvent.click(canvas.getByRole('combobox', { name: 'Players' }));
  await userEvent.click(canvas.getByRole('option', { name: /National/ }));
}

export const TopTen: Story = {
  decorators: [storyApp({ api: { [BOARD]: RANKED_FULL_LEADERBOARD } })],
  play: async ({ canvas }) => {
    await canvas.findByText('2286');
    await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent(/73%.*2\.31 bps.*64 apm/);
    await expect(canvas.getAllByRole('listitem')).toHaveLength(10);
  },
};
export const WithoutAverages: Story = {
  decorators: [
    storyApp({
      api: {
        [BOARD]: RANKED_LEADERBOARD.map((entry) => ({
          ...entry,
          bubblesPerSecond: null,
          attackPerMinute: null,
        })),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('– bps')).toHaveLength(4);
  },
};
export const FewPlayers: Story = {
  decorators: [storyApp({ api: { [BOARD]: RANKED_LEADERBOARD } })],
};
export const YouAreFurtherDown: Story = {
  args: { standing: STANDING },
  decorators: [storyApp({ api: { [BOARD]: RANKED_BELOW_THE_LIST } })],
  play: async ({ canvas }) => {
    const you = (await canvas.findByText('214')).closest('[aria-current]');
    await expect(you).toHaveTextContent('Zytronik');
  },
};
export const National: Story = {
  args: { standing: STANDING },
  decorators: [
    storyApp({ api: { [BOARD]: RANKED_BELOW_THE_LIST, [NATIONAL]: RANKED_LEADERBOARD } }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('214');
    await chooseNational(canvas);
    await canvas.findByText('12');
    await expect(canvas.queryByText('214')).toBeNull();
  },
};
export const CountryUnknown: Story = {
  decorators: [
    storyApp({
      api: {
        'POST auth/login': { ...SESSIONS.user, user: { ...SESSIONS.user.user, country: null } },
        [BOARD]: RANKED_FULL_LEADERBOARD,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('2286');
    await chooseNational(canvas);
    await canvas.findByText(/tell which country/);
    await expect(canvas.queryByRole('list')).toBeNull();
  },
};
export const SwitchingTakesLong: Story = {
  decorators: [storyApp({ api: { [BOARD]: RANKED_FULL_LEADERBOARD, [NATIONAL]: PENDING } })],
  play: async ({ canvas }) => {
    await canvas.findByText('2286');
    await chooseNational(canvas);
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
    await expect(canvas.getByText('2286')).toBeInTheDocument();
  },
};
export const Empty: Story = {
  decorators: [storyApp({ api: { [BOARD]: [] } })],
  play: async ({ canvas }) => {
    await canvas.findByText('Nobody is ranked yet.');
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { [BOARD]: PENDING } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
  },
};
export const Failed: Story = {
  decorators: [storyApp({ api: { [BOARD]: new ApiError(503, 'Back soon.') } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent("The leaderboard didn't load");
  },
};
export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ api: { [BOARD]: failsOnce(RANKED_FULL_LEADERBOARD) } })],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText('2286');
  },
};
