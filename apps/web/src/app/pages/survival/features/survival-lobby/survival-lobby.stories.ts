import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
} from '../../../../../stories/galaxy';
import {
  PROFILE,
  STANDING,
  SURVIVAL_BELOW_THE_LIST,
  SURVIVAL_FULL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../../../stories/sample-data';
import { PHONE, TABLET, deviceWith } from '../../../../../stories/play-device';
import { cannotPlay, rightOf, showsEveryRun } from '../../../../../stories/solo-lobby';
import { ApiError, PENDING, storyApp } from '../../../../../stories/story-app';
import { SoloRun } from '../../../../core/game/solo-run';
import { SurvivalLobby } from './survival-lobby';

const BOARD = 'GET solo/survival/leaderboard';
const API = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/survival/seasons': SURVIVAL_SEASONS,
  [BOARD]: SURVIVAL_FULL_LEADERBOARD,
  'GET game-settings/survival': PENDING,
};

function lobby(api: object = {}): ReturnType<typeof storyApp>[] {
  return [storyApp({ api: { ...API, ...api } })];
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
    const longest = canvas.getByRole('region', { name: 'Your longest' });
    await within(longest).findByText('3:48.045');
    await within(longest).findByText('#6 global');
    const play = canvas.getByRole('button', { name: 'play' });
    await waitFor(() =>
      expect(rightOf(canvas.getByRole('link', { name: 'Back' }))).toBeCloseTo(rightOf(play), 0),
    );
  },
};

export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: lobby(),
  play: showsEveryRun('Deepest runs'),
};
export const YouAreFurtherDown: Story = {
  decorators: lobby({ [BOARD]: SURVIVAL_BELOW_THE_LIST }),
  play: async (context) => {
    await context.canvas.findByText('#73 global');
    await showsEveryRun('Deepest runs')(context);
  },
};
export const YouAreFurtherDownInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: lobby({ [BOARD]: SURVIVAL_BELOW_THE_LIST }),
  play: showsEveryRun('Deepest runs'),
};
export const Loading: Story = {
  decorators: lobby({ [BOARD]: PENDING }),
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading your longest' });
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
  play: showsEveryRun('Deepest runs'),
};
