import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { cx, css } from 'styled-system/css';
import { failsOnce, startOver } from '../../../stories/fails-once';
import { ON_A_PHONE, onPaper } from '../../../stories/galaxy';
import {
  SESSIONS,
  SPRINT_BELOW_THE_LIST,
  SPRINT_FULL_LEADERBOARD,
  SPRINT_SEASONS,
  SURVIVAL_BELOW_THE_LIST,
  SURVIVAL_FULL_LEADERBOARD,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
  SURVIVAL_TWO_SEASONS,
} from '../../../stories/sample-data';
import { withGuestBest } from '../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { withToaster } from '../../../stories/toaster';
import { PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { TopRuns } from './top-runs';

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

const meta: Meta<TopRuns> = {
  title: 'Features/Top runs',
  component: TopRuns,
  decorators: withToaster,
  render: () => ({
    props: {
      space: cx(
        PLANET_COLORS.survival,
        css({ display: 'flex', flexDir: 'column', maxW: 'panel', p: 'section', bg: 'bg.canvas' }),
      ),
    },
    template: `<div data-galaxy [class]="space"><app-top-runs mode="survival" heading="Deepest runs" /></div>`,
  }),
};
export default meta;

type Story = StoryObj<TopRuns>;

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
  beforeEach: withGuestBest('survival', SURVIVAL_SEASONS),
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
const onACard: Partial<Story> = {
  render: () => ({
    props: { color: PLANET_COLORS.sprint },
    template: `
      <app-top-runs mode="sprint" heading="Fastest sprints" look="podium" [class]="color" />
    `,
  }),
};
function sprints(board: unknown): Story['decorators'] {
  return [
    storyApp({
      api: { 'GET solo/sprint/seasons': SPRINT_SEASONS, 'GET solo/sprint/leaderboard': board },
    }),
    ...onPaper,
  ];
}
export const Podium: Story = {
  ...onACard,
  decorators: sprints(SPRINT_FULL_LEADERBOARD),
  play: async ({ canvas }) => {
    const you = (await canvas.findByText('Zytronik')).closest('[aria-current]');
    await expect(you).toHaveTextContent(/^\s*6.* bps.* ago.*0:50\.162/);
  },
};
export const PodiumFocusOnYourRow: Story = {
  ...onACard,
  decorators: sprints(SPRINT_FULL_LEADERBOARD),
  play: async ({ canvas }) => {
    const name = await canvas.findByRole('link', { name: 'Zytronik' });
    const row = name.closest('[aria-current]')!;
    for (const link of [name, within(row as HTMLElement).getByRole('link', { name: /^Watch / })]) {
      link.focus();
      const { outlineColor, outlineStyle } = getComputedStyle(link);
      await expect(outlineStyle).toBe('solid');
      await expect(outlineColor).not.toBe(getComputedStyle(row).backgroundColor);
    }
  },
};
export const PodiumYouAreFurtherDown: Story = {
  ...onACard,
  decorators: sprints(SPRINT_BELOW_THE_LIST),
  play: async ({ canvas }) => {
    await expect((await canvas.findByText('87')).closest('li')).toBeNull();
  },
};
export const PodiumNoReplay: Story = {
  ...onACard,
  decorators: sprints({
    entries: SPRINT_FULL_LEADERBOARD.entries
      .slice(0, 3)
      .map((entry) => ({ ...entry, replayGameId: null })),
    you: null,
  }),
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('no replay')).toHaveLength(3);
  },
};
export const PodiumNobodyYet: Story = {
  ...onACard,
  decorators: sprints({ entries: [], you: null }),
  play: async ({ canvas }) => {
    await canvas.findByText('No times yet. Be the first!');
  },
};
export const PodiumOnAPhone: Story = {
  ...onACard,
  globals: ON_A_PHONE,
  decorators: sprints(SPRINT_FULL_LEADERBOARD),
};
export const PodiumLoading: Story = {
  ...onACard,
  decorators: sprints(PENDING),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
    await expect(canvas.getAllByRole('listitem')).toHaveLength(10);
  },
};
export const PodiumNotLoaded: Story = {
  ...onACard,
  decorators: sprints(new ApiError(503, 'Back soon.')),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [showing(SURVIVAL_FULL_LEADERBOARD)],
};
