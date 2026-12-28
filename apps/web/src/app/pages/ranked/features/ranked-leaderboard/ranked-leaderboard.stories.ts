import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { css } from 'styled-system/css';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import { ON_A_PHONE, smallestGap } from '../../../../../stories/galaxy';
import { withToaster } from '../../../../../stories/toaster';
import {
  RANKED_BELOW_THE_LIST,
  RANKED_FULL_LEADERBOARD,
  RANKED_LEADERBOARD,
  SESSIONS,
  STANDING,
} from '../../../../../stories/sample-data';
import { showsRowsToCome } from '../../../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { RankedLeaderboard } from './ranked-leaderboard';

const BOARD = 'GET ranked/leaderboard';
const NATIONAL = `${BOARD}?scope=national`;

const meta: Meta<RankedLeaderboard> = {
  title: 'Pages/Ranked/Features/Ranked leaderboard',
  component: RankedLeaderboard,
  decorators: withToaster,
  render: (args) => ({
    props: {
      ...args,
      card: css({
        display: 'flex',
        flexDir: 'column',
        maxW: '[100%]',
        stageW: { _wide: 620 },
        stageH: { _wide: 680 },
        p: 'section',
        bg: 'bg.canvas',
      }),
      fill: css({ flex: '1', minH: '0' }),
    },
    template: `
      <div data-galaxy>
        <div data-paper [class]="card">
          <app-ranked-leaderboard [version]="version" [standing]="standing" [class]="fill" />
        </div>
      </div>
    `,
  }),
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
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(10));
    await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent(/73%.*2\.31 bps.*64 apm/);
    const rows = canvas.getAllByRole('listitem');
    const list = canvas.getByRole('list').getBoundingClientRect();
    await expect(list.height).toBeGreaterThan(300);
    await expect(rows.at(-1)!.getBoundingClientRect().bottom).toBeLessThanOrEqual(list.bottom + 1);
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ api: { [BOARD]: RANKED_FULL_LEADERBOARD } })],
  play: async ({ canvas }) => {
    const rating = await canvas.findByText('2286');
    const row = rating.closest('li')!;
    const planet = row.querySelector('image')!.getBoundingClientRect();
    const drawnWidth = planet.width * 0.72;
    const texts = [within(row).getByText(/73%/), rating].map((text) => {
      const range = document.createRange();
      range.selectNodeContents(text.firstChild!);
      return range;
    });
    await expect(smallestGap(texts)).toBeGreaterThan(drawnWidth + 12);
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
    await waitFor(() => expect(canvas.queryByRole('list')).toBeNull());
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
  play: showsRowsToCome,
};
export const LoadingAfterAnEmptyList: Story = {
  decorators: [storyApp({ api: { [BOARD]: [], [NATIONAL]: PENDING } })],
  play: async (context) => {
    await context.canvas.findByText('Nobody is ranked yet.');
    await chooseNational(context.canvas);
    await showsRowsToCome(context);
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
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ api: { [BOARD]: failsOnce(PENDING) } })],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
    await expect(retry).toHaveFocus();
  },
};
