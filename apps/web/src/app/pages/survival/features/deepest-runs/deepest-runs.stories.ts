import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { cx, css } from 'styled-system/css';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import { ON_A_PHONE } from '../../../../../stories/galaxy';
import {
  SESSIONS,
  SURVIVAL_BELOW_THE_LIST,
  SURVIVAL_FULL_LEADERBOARD,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
  SURVIVAL_TWO_SEASONS,
} from '../../../../../stories/sample-data';
import { PENDING, storyApp } from '../../../../../stories/story-app';
import { withToaster } from '../../../../../stories/toaster';
import { PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { saveGuestBest } from '../../../../core/game/guest-bests';
import { removeStored } from '../../../../core/storage/storage';
import { DeepestRuns } from './deepest-runs';

const SEASONS = 'GET solo/survival/seasons';
const BOARD = 'GET solo/survival/leaderboard';

function showing(board: unknown, seasons: unknown = SURVIVAL_SEASONS): ReturnType<typeof storyApp> {
  return storyApp({ api: { [SEASONS]: seasons, [BOARD]: board } });
}

async function pick(
  canvas: ReturnType<typeof within>,
  list: string,
  option: string,
): Promise<void> {
  await userEvent.click(await canvas.findByRole('combobox', { name: list }));
  await userEvent.click(canvas.getByRole('option', { name: option }));
}

const meta: Meta<DeepestRuns> = {
  title: 'Pages/Survival/Features/Deepest runs',
  component: DeepestRuns,
  decorators: withToaster,
  render: () => ({
    props: {
      space: cx(
        PLANET_COLORS.survival,
        css({ display: 'flex', flexDir: 'column', maxW: 'panel', p: 'section', bg: 'bg.canvas' }),
      ),
    },
    template: `<div data-galaxy [class]="space"><app-deepest-runs /></div>`,
  }),
};
export default meta;

type Story = StoryObj<DeepestRuns>;

export const YouAreInTheList: Story = {
  decorators: [showing(SURVIVAL_FULL_LEADERBOARD)],
  play: async ({ canvas }) => {
    await canvas.findByText('simitomorrow');
    const you = canvas.getByText('Zytronik').closest('[aria-current]');
    await expect(you).toHaveTextContent(/^\s*6.*1\.60 bps.* ago.*3:48\.045/);
    await expect(canvas.getByText('simitomorrow').closest('[aria-current]')).toBeNull();
    await expect(canvas.getAllByRole('link', { name: /^Watch / })[0]).toHaveAttribute(
      'href',
      expect.stringMatching(/\/replays\/game-1$/),
    );
  },
};
export const YouAreFurtherDown: Story = {
  decorators: [showing(SURVIVAL_BELOW_THE_LIST)],
  play: async ({ canvas }) => {
    await expect((await canvas.findByText('73')).closest('li')).toBeNull();
  },
};
export const YouAreJustOutsideTheTopTen: Story = {
  decorators: [
    showing({
      entries: SURVIVAL_FULL_LEADERBOARD.entries.map((entry) => {
        if (entry.rank === 12) return { ...entry, username: 'Zytronik' };
        return entry.username === 'Zytronik' ? { ...entry, username: 'zephyr' } : entry;
      }),
      you: null,
    }),
  ],
  play: async ({ canvas }) => {
    const you = await canvas.findByText('Zytronik');
    const list = canvas.getByRole('list', { name: 'Deepest runs' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(10);
    await expect(you.closest('[aria-current]')).toHaveTextContent(/^\s*12/);
    await expect(you.closest('li')).toBeNull();
  },
};
export const NoReplay: Story = {
  decorators: [
    showing({
      entries: SURVIVAL_LEADERBOARD.entries.map((entry) => ({ ...entry, replayGameId: null })),
      you: null,
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('no replay')).toHaveLength(3);
  },
};
export const OneAfterAnother: Story = {
  decorators: [showing(SURVIVAL_FULL_LEADERBOARD)],
  play: async ({ canvas }) => {
    const rows = within(await canvas.findByRole('list')).getAllByRole('listitem');
    const seen = (): number[] => rows.map((row) => Number(getComputedStyle(row).opacity));
    await waitFor(() => {
      const [first, last] = [seen()[0], seen().at(-1)];
      return expect(first! > 0.5 && last === 0).toBe(true);
    });
    await waitFor(() => expect(seen().every((opacity) => opacity === 1)).toBe(true), {
      timeout: 3000,
    });
  },
};
export const NobodyYet: Story = {
  decorators: [showing({ entries: [], you: null })],
  play: async ({ canvas }) => {
    await canvas.findByText('No runs yet. Be the first!');
    await expect(canvas.queryByRole('list', { name: 'Deepest runs' })).toBeNull();
  },
};
export const AnotherSeason: Story = {
  decorators: [showing(SURVIVAL_LEADERBOARD, SURVIVAL_TWO_SEASONS)],
  play: async ({ canvas }) => {
    await pick(canvas, 'Season', 'Preseason');
    await expect(canvas.getByRole('combobox', { name: 'Season' })).toHaveTextContent('Preseason');
    await canvas.findByText('simitomorrow');
  },
};
export const CountryUnknown: Story = {
  decorators: [
    storyApp({
      api: {
        'POST auth/login': { ...SESSIONS.user, user: { ...SESSIONS.user.user, country: null } },
        [SEASONS]: SURVIVAL_SEASONS,
        [BOARD]: SURVIVAL_LEADERBOARD,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await pick(canvas, 'Players', 'National');
    await canvas.findByText(/tell which country/);
  },
};
export const GuestsOwnRuns: Story = {
  beforeEach: () => {
    removeStored('blubbio.survivals');
    saveGuestBest('survival', {
      result: 62_500,
      shotsPerSecond: 1.4,
      headStart: 0,
      achievedAt: '2026-07-01T10:00:00.000Z',
      seasonId: SURVIVAL_SEASONS[0]?.id ?? 1,
    });
    return (): void => removeStored('blubbio.survivals');
  },
  decorators: [
    storyApp({
      session: 'guest',
      api: { [SEASONS]: SURVIVAL_SEASONS, [BOARD]: SURVIVAL_LEADERBOARD },
    }),
  ],
  play: async ({ canvas }) => {
    await pick(canvas, 'Players', 'Me');
    await canvas.findByText('1:02.500');
    await canvas.findByText(/Saved in this browser only/);
  },
};
export const Loading: Story = {
  decorators: [showing(PENDING)],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
    await expect(canvas.getAllByRole('listitem')).toHaveLength(10);
    await expect(canvas.getByRole('combobox', { name: 'Players' })).not.toHaveAttribute(
      'aria-busy',
    );
  },
};

export const LoadingAnotherList: Story = {
  decorators: [
    storyApp({
      api: {
        [SEASONS]: SURVIVAL_SEASONS,
        [BOARD]: SURVIVAL_LEADERBOARD,
        'GET solo/survival/mine': PENDING,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('simitomorrow');
    await pick(canvas, 'Players', 'Me');
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
    await expect(canvas.getAllByRole('listitem')).toHaveLength(10);
    await expect(canvas.getByRole('combobox', { name: 'Players' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  },
};
export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [showing(failsOnce(SURVIVAL_LEADERBOARD))],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText('simitomorrow');
  },
};
export const SeasonsLoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [showing(SURVIVAL_LEADERBOARD, failsOnce(SURVIVAL_SEASONS))],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText('simitomorrow');
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [showing(failsOnce(PENDING))],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await expect(retry).toHaveAttribute('aria-busy', 'true');
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [showing(SURVIVAL_FULL_LEADERBOARD)],
};
