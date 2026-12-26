import type { SoloLeaderboard } from '@blubbio/shared';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { cx, css } from 'styled-system/css';
import { failsOnce, startOver } from '../../../stories/fails-once';
import { ON_A_PHONE, onPaper } from '../../../stories/galaxy';
import {
  HIGHSCORE_BELOW_THE_LIST,
  HIGHSCORE_FULL_LEADERBOARD,
  HIGHSCORE_SEASONS,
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
import { GUEST_BEST_KEYS } from '../../core/game/guest-bests';
import { writeJson, removeStored } from '../../core/storage/storage';
import { TopRuns } from './top-runs';

const SEASONS = 'GET solo/survival/seasons';
const BOARD = 'GET solo/survival/leaderboard';

function showing(board: unknown, seasons: unknown = SURVIVAL_SEASONS): ReturnType<typeof storyApp> {
  return storyApp({ api: { [SEASONS]: seasons, [BOARD]: board } });
}

function withYouAt(rank: number, board: SoloLeaderboard): SoloLeaderboard {
  return {
    entries: board.entries.map((entry) => {
      if (entry.rank === rank) return { ...entry, username: 'Zytronik' };
      return entry.username === 'Zytronik' ? { ...entry, username: 'zephyr' } : entry;
    }),
    you: null,
  };
}

async function pick(
  canvas: ReturnType<typeof within>,
  list: string,
  option: string,
): Promise<void> {
  await userEvent.click(await canvas.findByRole('combobox', { name: list }));
  await userEvent.click(canvas.getByRole('option', { name: option }));
}

const space = css.raw({
  display: 'flex',
  flexDir: 'column',
  stageH: { _wide: 680 },
  p: 'section',
  bg: 'bg.canvas',
});
const SPACE = css(space, { maxW: 'panel' });
const WIDE_SPACE = css(space, { stageW: { _wide: 680 } });

const meta: Meta<TopRuns> = {
  title: 'Features/Top runs',
  component: TopRuns,
  decorators: withToaster,
  args: { mode: 'survival', heading: 'Deepest runs', look: 'sinking' },
  render: (args) => ({
    props: {
      ...args,
      fill: css({ flex: '1', minH: '0' }),
      space: cx(PLANET_COLORS[args.mode], args.look === 'planets' ? WIDE_SPACE : SPACE),
    },
    template: `
      <div data-galaxy [class]="space">
        <app-top-runs [mode]="mode" [heading]="heading" [look]="look" [class]="fill" />
      </div>
    `,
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
  decorators: [showing(withYouAt(12, SURVIVAL_FULL_LEADERBOARD))],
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
    await canvas.findByText('simitomorrow');
    const rows = within(canvas.getByRole('list')).getAllByRole('listitem');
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
    await expect(canvas.getByRole('list', { name: 'Deepest runs' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await waitFor(() => expect(canvas.getByText('simitomorrow')).toBeVisible());
    await expect(canvas.getByRole('combobox', { name: 'Players' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  },
};
export const LoadingAfterAnEmptyList: Story = {
  decorators: [
    storyApp({
      api: {
        [SEASONS]: SURVIVAL_SEASONS,
        [BOARD]: { entries: [], you: null },
        'GET solo/survival/mine': PENDING,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('No runs yet. Be the first!');
    await pick(canvas, 'Players', 'Me');
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
    await expect(canvas.getAllByRole('listitem')).toHaveLength(10);
  },
};
export const SwitchingLists: Story = {
  decorators: [
    storyApp({
      api: {
        [SEASONS]: SURVIVAL_SEASONS,
        [BOARD]: SURVIVAL_LEADERBOARD,
        'GET solo/survival/mine': SURVIVAL_FULL_LEADERBOARD,
      },
    }),
  ],
  play: async ({ canvas }) => {
    const first = await canvas.findByText('simitomorrow');
    await waitFor(() => expect(getComputedStyle(first.closest('li')!).opacity).toBe('1'), {
      timeout: 3000,
    });
    await pick(canvas, 'Players', 'Me');
    const arriving = (await canvas.findByText('comet')).closest('ol')!;
    await expect(canvas.getAllByRole('list', { name: 'Deepest runs' })).toHaveLength(2);
    await expect(getComputedStyle(within(arriving).getAllByRole('listitem').at(-1)!).opacity).toBe(
      '0',
    );
    await waitFor(() =>
      expect(canvas.getAllByRole('list', { name: 'Deepest runs' })).toHaveLength(1),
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

const onPlanets: Partial<Story> = {
  args: { mode: 'highscore', heading: 'Highest scores', look: 'planets' },
};
function scores(board: unknown): Story['decorators'] {
  return [
    storyApp({
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': board,
      },
    }),
  ];
}
export const Planets: Story = {
  ...onPlanets,
  decorators: scores(HIGHSCORE_FULL_LEADERBOARD),
  play: async ({ canvas }) => {
    const first = (await canvas.findByText('148,210')).closest('li');
    await expect(first).toHaveTextContent(/#1\s*148,210\s*simitomorrow\s*298 bubbles\s*combo 13/);
    await expect(canvas.getAllByRole('link', { name: /^Watch / })).toHaveLength(10);
    const you = canvas.getByText('Zytronik').closest('[aria-current]');
    await expect(you).toHaveTextContent(/^\s*6.*228 bubbles.*combo 8.* ago.*89,260/);
  },
};
export const PlanetsYouAreFirst: Story = {
  ...onPlanets,
  decorators: scores(withYouAt(1, HIGHSCORE_FULL_LEADERBOARD)),
  play: async ({ canvas }) => {
    const name = await canvas.findByRole('link', { name: 'Zytronik' });
    await expect(name.closest('[aria-current]')).toHaveTextContent('#1');
  },
};
export const PlanetsOnlyYourRun: Story = {
  ...onPlanets,
  decorators: scores({ entries: [{ ...HIGHSCORE_BELOW_THE_LIST.you, rank: 1 }], you: null }),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('link', { name: 'Zytronik' });
    const list = canvas.getByRole('list', { name: 'Highest scores' });
    const planet = canvasElement.querySelector('li app-ball')!;
    const ring = Math.max(
      ...[...getComputedStyle(planet).boxShadow.matchAll(/([\d.]+)px/g)].map(([, px]) =>
        Number(px),
      ),
    );
    await expect(ring).toBeGreaterThan(0);
    await expect(planet.clientHeight).toBeGreaterThan(0);
    const place = planet.closest('li')!;
    const { offsetTop, offsetHeight } = place;
    await expect(offsetTop).toBeGreaterThan(ring);
    await expect(list.clientHeight - offsetTop - offsetHeight).toBeGreaterThan(ring);
  },
};
export const PlanetsLoadingAnotherList: Story = {
  ...onPlanets,
  decorators: [
    storyApp({
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_FULL_LEADERBOARD,
        'GET solo/highscore/mine': PENDING,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('#1');
    await pick(canvas, 'Players', 'Me');
    await expect(canvas.getByRole('list', { name: 'Highest scores' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    await expect(canvas.getByText('#1')).toBeInTheDocument();
  },
};
export const PlanetsGuestRunsWithoutACombo: Story = {
  ...onPlanets,
  beforeEach: () => {
    writeJson(
      GUEST_BEST_KEYS.highscore,
      [42_300, 31_150, 20_480, 9_760].map((result) => ({
        result,
        shotsPerSecond: 1.4,
        achievedAt: '2026-07-01T10:00:00.000Z',
        seasonId: HIGHSCORE_SEASONS[0]?.id,
      })),
    );
    return () => removeStored(GUEST_BEST_KEYS.highscore);
  },
  decorators: [
    storyApp({
      session: 'guest',
      api: {
        'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
        'GET solo/highscore/leaderboard': HIGHSCORE_FULL_LEADERBOARD,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await pick(canvas, 'Players', 'Me');
    await canvas.findByText('9,760');
    await waitFor(() => expect(canvas.queryByText(/combo|bubbles/)).toBeNull());
  },
};
export const PlanetsYouAreFurtherDown: Story = {
  ...onPlanets,
  decorators: scores(HIGHSCORE_BELOW_THE_LIST),
  play: async ({ canvas }) => {
    await expect((await canvas.findByText('64')).closest('li')).toBeNull();
  },
};
export const PlanetsOnlyOneRun: Story = {
  ...onPlanets,
  decorators: scores({ entries: HIGHSCORE_FULL_LEADERBOARD.entries.slice(0, 1), you: null }),
  play: async ({ canvas }) => {
    await canvas.findByText('#1');
    await expect(canvas.getAllByRole('listitem')).toHaveLength(1);
  },
};
export const PlanetsNoReplay: Story = {
  ...onPlanets,
  decorators: scores({
    entries: HIGHSCORE_FULL_LEADERBOARD.entries
      .slice(0, 4)
      .map((entry) => ({ ...entry, replayGameId: null })),
    you: null,
  }),
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByText('no replay')).toHaveLength(4);
  },
};
export const PlanetsNobodyYet: Story = {
  ...onPlanets,
  decorators: scores({ entries: [], you: null }),
  play: async ({ canvas }) => {
    await canvas.findByText('No scores yet. Be the first!');
  },
};
export const PlanetsOnAPhone: Story = {
  ...onPlanets,
  globals: ON_A_PHONE,
  decorators: scores(HIGHSCORE_FULL_LEADERBOARD),
};
export const PlanetsLoading: Story = {
  ...onPlanets,
  decorators: scores(PENDING),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
    await expect(canvas.getAllByRole('listitem')).toHaveLength(10);
  },
};
export const PlanetsNotLoaded: Story = {
  ...onPlanets,
  decorators: scores(new ApiError(503, 'Back soon.')),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
  },
};
