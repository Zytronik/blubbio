import {
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  inTheGalaxy,
  pointAt,
  smallestGap,
} from '../../../stories/galaxy';
import {
  HIGHSCORE_LEADERBOARD,
  HIGHSCORE_SEASONS,
  LEADERBOARD,
  LONG_NAMED_ADMIN,
  PROFILE,
  STANDING,
  SURVIVAL_LEADERBOARD,
  SURVIVAL_SEASONS,
} from '../../../stories/sample-data';
import { IN_THE_QUEUE } from '../../../stories/ranked-queue';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { RankedQueue } from '../../features/ranked-queue/ranked-queue';
import { SoloMenuPage } from './solo-menu-page';

const RECORDS = {
  'GET profiles/Zytronik': { ...PROFILE, ranked: STANDING },
  'GET solo/sprint/leaderboard': LEADERBOARD,
  'GET solo/highscore/seasons': HIGHSCORE_SEASONS,
  'GET solo/highscore/leaderboard': HIGHSCORE_LEADERBOARD,
  'GET solo/survival/seasons': SURVIVAL_SEASONS,
  'GET solo/survival/leaderboard': SURVIVAL_LEADERBOARD,
};

const meta: Meta<SoloMenuPage> = {
  title: 'Pages/Solo menu/Page',
  component: SoloMenuPage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
};
export default meta;

type Story = StoryObj<SoloMenuPage>;

export const Sprint: Story = {
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'Sprint' });
    await expect(canvas.getByRole('link', { name: 'Play Sprint' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/solo\/sprint$/),
    );
    await expect(canvas.getByRole('link', { name: 'About Sprint' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/wiki\/sprint$/),
    );
    await expect(canvas.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/$/),
    );
  },
};
export const HighscorePicked: Story = {
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Highscore/ }));
    await canvas.findByRole('heading', { name: 'Highscore' });
    await canvas.findByRole('link', { name: 'Play Highscore' });
  },
};
export const SurvivalPicked: Story = {
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Survival/ }));
    await canvas.findByRole('heading', { name: 'Survival' });
    await canvas.findByRole('link', { name: 'Play Survival' });
  },
};
export const SurvivalInALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas, canvasElement }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Survival/ }));
    const go = await canvas.findByRole('link', { name: 'Play Survival' });
    const card = canvasElement.querySelector('section[data-paper]')!;
    const back = canvas.getByRole('link', { name: 'Back' });
    const badge = canvas.getByRole('link', { name: 'Your profile' });
    await waitFor(() => expect(smallestGap([badge, card, go, back])).toBeGreaterThan(4));
    await waitFor(() => expect(smallestGap([card, go])).toBeGreaterThan(18));
  },
};
export const Guest: Story = { decorators: [storyApp({ session: 'guest', api: RECORDS })] };
export const RecordsLoading: Story = {
  decorators: [storyApp({ api: { ...RECORDS, 'GET solo/sprint/leaderboard': PENDING } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('status', { name: 'Loading the records' });
  },
};
export const RecordsNotLoaded: Story = {
  decorators: [
    storyApp({
      api: { ...RECORDS, 'GET solo/sprint/leaderboard': new ApiError(503, 'Back soon.') },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
  },
};
export const SettingsNotLoaded: Story = {
  decorators: [
    storyApp({ api: { ...RECORDS, 'GET game-settings/sprint': new ApiError(503, 'Back soon.') } }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('… bubbles');
    await canvas.findByText('2 minutes on the clock');
    await expect(canvas.queryByText(/\{sprint/)).toBeNull();
  },
};
export const WaitingForARankedMatch: Story = {
  globals: ON_A_PHONE,
  decorators: [
    componentWrapperDecorator((story) => `${story}<app-ranked-queue />`),
    moduleMetadata({ imports: [RankedQueue] }),
    storyApp({ api: RECORDS, ...IN_THE_QUEUE }),
  ],
  play: async ({ canvas }) => {
    const bar = await canvas.findByRole('status');
    const go = canvas.getByRole('link', { name: 'Play Sprint' });
    await waitFor(() => {
      scrollTo(0, document.documentElement.scrollHeight);
      const { bottom } = go.getBoundingClientRect();
      return expect(bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().top);
    });
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas, canvasElement }) => {
    const card = canvasElement.querySelector('section[data-paper]')!;
    const go = await canvas.findByRole('link', { name: 'Play Sprint' });
    await waitFor(() => expect(smallestGap([card, go])).toBeGreaterThan(40), { timeout: 3000 });
    await expect(canvas.getByRole('main').getBoundingClientRect().bottom).toBeGreaterThan(
      go.getBoundingClientRect().bottom + 30,
    );
  },
};
export const HighscoreOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Highscore/ }));
    const title = await canvas.findByRole('heading', { name: 'Highscore' });
    const text = document.createRange();
    text.selectNodeContents(title);
    const about = canvas.getByRole('link', { name: 'About Highscore' });
    await expect(text.getBoundingClientRect().right).toBeLessThan(
      about.getBoundingClientRect().left,
    );
  },
};
export const SurvivalOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas }) => {
    await pointAt(await canvas.findByRole('link', { name: /^Survival/ }));
    await canvas.findByRole('heading', { name: 'Survival' });
  },
};
export const LongNamedAdminOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [
    storyApp({
      session: LONG_NAMED_ADMIN,
      api: {
        ...RECORDS,
        [`GET profiles/${LONG_NAMED_ADMIN.user.username}`]: { ...PROFILE, ranked: STANDING },
      },
    }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText(new RegExp(String(STANDING.rating)));
    const bell = await canvas.findByRole('link', { name: 'Notifications' });
    const back = canvas.getByRole('link', { name: 'Back' });
    await waitFor(() => expect(smallestGap([bell, back])).toBeGreaterThan(4));
  },
};
export const RankNotLoadedOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [
    storyApp({ api: { ...RECORDS, 'GET profiles/Zytronik': new ApiError(503, 'Back soon.') } }),
  ],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    const bell = canvas.getByRole('link', { name: 'Notifications' });
    const back = canvas.getByRole('link', { name: 'Back' });
    await waitFor(() => expect(smallestGap([bell, back])).toBeGreaterThan(4));
    await expect(retry.scrollWidth).toBeLessThanOrEqual(retry.offsetWidth);
  },
};
export const GuestOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [storyApp({ session: 'guest', api: RECORDS })],
  play: async ({ canvas }) => {
    const account = await canvas.findByRole('button', { name: 'make an account' });
    const back = canvas.getByRole('link', { name: 'Back' });
    await waitFor(() => expect(smallestGap([account, back])).toBeGreaterThan(4));
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  decorators: [storyApp({ api: RECORDS })],
};
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [storyApp({ api: RECORDS })],
  play: async ({ canvas, canvasElement }) => {
    const badge = await canvas.findByRole('link', { name: 'Your profile' });
    const card = canvasElement.querySelector('section[data-paper]')!;
    const go = canvas.getByRole('link', { name: 'Play Sprint' });
    const back = canvas.getByRole('link', { name: 'Back' });
    await waitFor(() => expect(smallestGap([badge, card, go, back])).toBeGreaterThan(8), {
      timeout: 3000,
    });
    await waitFor(() => expect(smallestGap([card, go])).toBeGreaterThan(34), { timeout: 3000 });
  },
};
