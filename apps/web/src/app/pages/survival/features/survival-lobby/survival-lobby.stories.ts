import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, fireEvent, fn, userEvent, waitFor, within } from 'storybook/test';
import { failsOnce, startOver } from '../../../../../stories/fails-once';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  smallestGap,
} from '../../../../../stories/galaxy';
import {
  PROFILE,
  STANDING,
  SURVIVAL_BELOW_THE_LIST,
  SURVIVAL_FULL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../../../stories/sample-data';
import { PHONE, TABLET, deviceWith } from '../../../../../stories/play-device';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { hasLanded } from '../../../../core/galaxy/has-landed';
import { saveGuestBest } from '../../../../core/game/guest-bests';
import { SoloRun } from '../../../../core/game/solo-run';
import { removeStored } from '../../../../core/storage/storage';
import { SurvivalLobby } from './survival-lobby';

const BOARD = 'GET solo/survival/leaderboard';
const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/survival/seasons': SURVIVAL_SEASONS,
  [BOARD]: SURVIVAL_FULL_LEADERBOARD,
  'GET game-settings/survival': PENDING,
};

function lobby(
  api: object = {},
  session: 'user' | 'guest' = 'user',
): ReturnType<typeof storyApp>[] {
  return [storyApp({ session, api: { ...API, ...api } })];
}

function rightOf(element: Element): number {
  return element.getBoundingClientRect().right;
}

const meta: Meta<SurvivalLobby> = {
  title: 'Pages/Survival/Features/Survival lobby',
  component: SurvivalLobby,
  parameters: GALAXY_PAGE,
  decorators: [moduleMetadata({ providers: [SoloRun] }), ...inTheGalaxy],
};
export default meta;

type Story = StoryObj<SurvivalLobby>;

export const Loaded: Story = {
  decorators: lobby(),
  play: async ({ canvas }) => {
    const longest = canvas.getByRole('region', { name: 'Your longest run' });
    await within(longest).findByText('3:48.045');
    await within(longest).findByText('#6 global');
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(() =>
      expect(rightOf(canvas.getByRole('link', { name: 'Back' }))).toBeCloseTo(rightOf(play), 0),
    );
  },
};
const showsTenRuns: NonNullable<Story['play']> = async ({ canvas, canvasElement }) => {
  const list = await canvas.findByRole('list', { name: 'Deepest runs' });
  const back = canvas.getByRole('link', { name: 'Back' });
  const you = canvasElement.querySelector('[aria-current]') ?? list;
  await waitFor(async () => {
    const { bottom } = list.getBoundingClientRect();
    const inView = within(list)
      .getAllByRole('listitem')
      .filter((run) => run.getBoundingClientRect().bottom <= bottom + 1);
    await expect(inView).toHaveLength(10);
    await expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight + 1);
    await expect(smallestGap([you, back])).toBeGreaterThan(10);
  });
};

export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  play: showsTenRuns,
};
export const YouAreFurtherDown: Story = {
  decorators: lobby({ [BOARD]: SURVIVAL_BELOW_THE_LIST }),
  play: async (context) => {
    await context.canvas.findByText('#73 global');
    await showsTenRuns(context);
  },
};
export const YouAreFurtherDownInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby({ [BOARD]: SURVIVAL_BELOW_THE_LIST }),
  play: showsTenRuns,
};
export const NoRunsYet: Story = {
  decorators: lobby({ [BOARD]: { entries: [], you: null } }),
  play: async ({ canvas }) => {
    await canvas.findByText('No runs yet');
  },
};
export const Guest: Story = {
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
  decorators: lobby({}, 'guest'),
  play: async ({ canvas }) => {
    await canvas.findByText('1:02.500');
    await canvas.findByText('In this browser');
  },
};
export const Loading: Story = {
  decorators: lobby({ [BOARD]: PENDING }),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading your longest run' });
    await canvas.findByRole('status', { name: 'Loading the leaderboard' });
  },
};
export const NotLoaded: Story = {
  decorators: lobby({ [BOARD]: new ApiError(503, 'Back soon.') }),
  play: async ({ canvas }) => {
    await waitFor(() =>
      expect(canvas.getAllByRole('button', { name: 'try again' })).toHaveLength(2),
    );
    await expect(canvas.getByRole('button', { name: 'play' })).toBeEnabled();
  },
};

export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: lobby({ [BOARD]: failsOnce(PENDING) }),
  play: async ({ canvas }) => {
    const longest = canvas.getByRole('region', { name: 'Your longest run' });
    const retry = await within(longest).findByRole('button', { name: 'try again' });
    await waitFor(() => userEvent.click(retry));
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
  },
};
export const StartingWithEnter: Story = {
  decorators: lobby(),
  play: async ({ canvas }) => {
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(async () => {
      await fireEvent.keyDown(document.body, { key: 'Enter', code: 'Enter' });
      await expect(play).toBeDisabled();
    });
    await expect(play).toHaveAttribute('aria-busy', 'true');
  },
};
export const KeysInTheOpenDropdownStayThere: Story = {
  decorators: lobby(),
  play: async ({ canvas }) => {
    const players = canvas.getByRole('combobox', { name: 'Players' });
    const back = fn();
    await waitFor(() => userEvent.click(players));
    await canvas.findByRole('listbox', { name: 'Players' });
    document.addEventListener('keydown', back);
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', back);
    await expect(back).not.toHaveBeenCalled();
    await expect(canvas.queryByRole('listbox')).toBeNull();
    await expect(canvas.getByRole('button', { name: 'play' })).toBeEnabled();
  },
};
export const EnterOnAnotherButtonStartsNothing: Story = {
  decorators: lobby({ [BOARD]: new ApiError(503, 'Back soon.') }),
  play: async ({ canvas }) => {
    const [retry] = await canvas.findAllByRole('button', { name: 'try again' });
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(() => expect(hasLanded(play)).toBe(true));
    retry!.focus();
    await expect(retry).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(play).toBeEnabled();
  },
};
const cannotPlay: NonNullable<Story['play']> = async ({ canvas }) => {
  await canvas.findByText('simitomorrow');
  await expect(canvas.queryByRole('button', { name: 'play' })).toBeNull();
  await expect(canvas.queryByText('enter play')).toBeNull();
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: lobby(),
  beforeEach: () => deviceWith(PHONE),
  play: async (context) => {
    await context.canvas.findByText(/too small to play/);
    await cannotPlay(context);
  },
};
export const OnATabletWithoutAKeyboard: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  beforeEach: () => deviceWith(TABLET),
  play: async (context) => {
    await context.canvas.findByText(/need a keyboard/);
    await cannotPlay(context);
  },
};
export const OnATablet: Story = { globals: ON_A_TABLET, decorators: lobby() };
export const InALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby(),
  play: showsTenRuns,
};
