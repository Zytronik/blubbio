import {
  ChangeDetectionStrategy,
  Component,
  inject,
  provideAppInitializer,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import type { ProfileStats, RankedStats } from '@blubbio/shared';
import {
  applicationConfig,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular-vite';
import { wait } from '../../core/time/timers';
import { expect, spyOn, userEvent, waitFor } from 'storybook/test';
import { GALAXY_PAGE, ON_A_PHONE, ON_A_TABLET, inTheGalaxy } from '../../../stories/galaxy';
import {
  FRIENDS,
  MATCH_FOUND,
  PROFILE,
  SPRINT_SEASONS,
  STANDING,
  UNRANKED_STANDING,
} from '../../../stories/sample-data';
import {
  HIGHSCORE_GAMES,
  NEW_PLAYER_STATS,
  PROFILE_STATS,
  RANKED_GAMES,
  SPRINT_GAMES,
} from '../../../stories/sample-profile';
import { failsOnce, startOver } from '../../../stories/fails-once';
import { ApiError, PENDING, serverSends, storyApp } from '../../../stories/story-app';
import { MenuSound } from '../../core/audio/menu-sound';
import { WayBack } from '../../core/navigation/way-back';
import { ProfileFlight } from '../../core/profiles/profile-flight';
import { RankedStore } from '../../core/ranked/ranked.store';
import { ProfilePage } from './profile-page';

const RING_WIDTH = 20;
const HIGHSCORE_SEASON = [SPRINT_SEASONS[0]];
const API = {
  'GET profiles/Zytronik': PROFILE,
  'GET profiles/Zytronik/stats': PROFILE_STATS,
  'GET profiles/Zytronik/games': SPRINT_GAMES,
  'GET profiles/Zytronik/games?mode=ranked': RANKED_GAMES,
  'GET profiles/Zytronik/games?mode=highscore&season=2': HIGHSCORE_GAMES,
  'GET solo/highscore/seasons': HIGHSCORE_SEASON,
  'GET solo/survival/seasons': HIGHSCORE_SEASON,
};

const withRanked = (ranked: Partial<RankedStats>): ProfileStats => ({
  ...PROFILE_STATS,
  ranked: { ...PROFILE_STATS.ranked, ...ranked },
});

const openedFrom = (...pages: string[]): ReturnType<typeof applicationConfig> =>
  applicationConfig({
    providers: [
      provideAppInitializer(() => {
        const router = inject(Router);
        const wayBack = inject(WayBack);
        for (const page of pages.slice(0, -1)) wayBack.from(router.parseUrl(page));
        spyOn(router, 'currentNavigation').mockReturnValue({
          previousNavigation: { finalUrl: router.parseUrl(pages.at(-1)!) },
        } as ReturnType<Router['currentNavigation']>);
      }),
    ],
  });
const goesBackTo =
  (page: string): Story['play'] =>
  async ({ canvas }) => {
    const back = await canvas.findByRole<HTMLAnchorElement>('link', { name: 'Back' });
    await expect(back.pathname).toBe(page);
  };

let flight: ProfileFlight;
let router: Router;
const goTo = (page: string): Promise<boolean> =>
  router.navigateByUrl(page, { skipLocationChange: true });

@Component({
  selector: 'app-two-profiles',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, ProfilePage],
  template: `
    <app-profile-page [username]="username()" />
    <button
      type="button"
      appMenuSound
      style="position: fixed; bottom: 0; z-index: 9"
      (click)="swap()"
    >
      Swap
    </button>
  `,
})
class TwoProfiles {
  protected readonly username = signal('Zytronik');

  protected swap(): void {
    this.username.update((name) => (name === 'Zytronik' ? 'stranger' : 'Zytronik'));
  }
}

const meta: Meta<ProfilePage> = {
  title: 'Pages/Profile/Page',
  component: ProfilePage,
  parameters: GALAXY_PAGE,
  decorators: inTheGalaxy,
  args: { username: 'Zytronik' },
  render: (args) => ({
    props: args,
    template: `<app-profile-page [username]="username" />`,
  }),
};
export default meta;

type Story = StoryObj<ProfilePage>;

export const Yourself: Story = { decorators: [storyApp({ api: API })] };
export const PickingAMode: Story = {
  decorators: [storyApp({ api: API })],
  play: async ({ canvas }) => {
    await canvas.findByRole('tabpanel', { name: 'Ranked' });
    await userEvent.click(canvas.getByRole('tab', { name: /^Survival/ }));
    await expect(canvas.getByRole('tabpanel', { name: 'Survival' })).toBeInTheDocument();
    await expect(canvas.queryByRole('tabpanel', { name: 'Ranked' })).toBeNull();
  },
};
export const WithoutRankedMatches: Story = {
  decorators: [
    storyApp({ api: { ...API, 'GET profiles/Zytronik/stats': withRanked({ standing: null }) } }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('tabpanel', { name: 'Sprint' })).toBeInTheDocument();
  },
};
export const AnotherPlayer: Story = {
  args: { username: 'stranger' },
  decorators: [
    storyApp({
      api: {
        'GET friends': FRIENDS,
        'GET profiles/stranger': { ...PROFILE, username: 'stranger' },
        'GET profiles/stranger/stats': PROFILE_STATS,
        ...API,
        'GET profiles/stranger/games': SPRINT_GAMES,
        'GET profiles/stranger/games?mode=ranked': RANKED_GAMES,
      },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'Add friend' })).toBeEnabled();
  },
};
export const NewPlayer: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik': { ...PROFILE, avatarUrl: null, bannerUrl: null },
        'GET profiles/Zytronik/stats': NEW_PLAYER_STATS,
      },
    }),
  ],
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText('No ranked matches yet.')).toBeInTheDocument();
    await expect(canvasElement.querySelector('app-profile-page > img')).toBeNull();
    await expect(canvas.getAllByRole('tab', { name: /Not played$/ })).toHaveLength(4);
    await userEvent.click(canvas.getByRole('tab', { name: /^Sprint/ }));
    await expect(canvas.getByText('No runs yet.')).toBeInTheDocument();
  },
};
export const PictureArrivesBeforeTheStats: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET profiles/Zytronik/stats': PENDING },
      init: () => inject(ProfileFlight).leaveFor(PROFILE, new Map([['ranked', document.body]])),
    }),
  ],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelector('app-profile-head app-avatar')).not.toBeNull();
    await expect(canvas.getAllByRole('tab')).toHaveLength(4);
    await expect(canvas.queryByRole('tabpanel')).toBeNull();
  },
};
export const ModePickedBeforeTheStats: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET profiles/Zytronik/stats': () => wait(500).then(() => PROFILE_STATS) },
      init: () => inject(ProfileFlight).leaveFor(PROFILE, new Map([['ranked', document.body]])),
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('tab', { name: 'Sprint' }));
    await expect(await canvas.findByRole('tabpanel', { name: 'Sprint' })).toBeInTheDocument();
    await expect(canvas.queryByRole('tabpanel', { name: 'Ranked' })).toBeNull();
  },
};
export const PlayedSinceThePreview: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik': { ...PROFILE, ranked: { ...STANDING, rating: 1494 } },
      },
    }),
  ],
  play: async ({ canvas }) => {
    const panel = await canvas.findByRole('tabpanel', { name: 'Ranked' });
    await expect(panel).toHaveTextContent('1512');
    await waitFor(() =>
      expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent(/\+18 Elo\s*1512/),
    );
  },
};
export const PlayedWhileOnAnotherTab: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik/games?mode=ranked': {
          ...RANKED_GAMES,
          games: [
            { ...RANKED_GAMES.games[0]!, id: 'match-new', playedAt: new Date().toISOString() },
            ...RANKED_GAMES.games,
          ],
        },
      },
    }),
  ],
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(6));
    const [unrated, last] = canvas.getAllByRole('listitem');
    await expect(unrated).toHaveTextContent('+18 Elo');
    await expect(unrated).not.toHaveTextContent('1512');
    await expect(last).toHaveTextContent(/\+18 Elo\s*1512/);
  },
};
export const ForwardToAProfileSeenBefore: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/stranger': { ...PROFILE, username: 'stranger' },
        'GET profiles/stranger/stats': PROFILE_STATS,
      },
      init: () => {
        flight = inject(ProfileFlight);
      },
    }),
    moduleMetadata({ imports: [TwoProfiles] }),
  ],
  render: () => ({ template: '<app-two-profiles />' }),
  play: async ({ canvas, canvasElement }) => {
    const swap = canvas.getByRole('button', { name: 'Swap' });
    const flights = (): Animation[] =>
      canvasElement
        .querySelector('app-profile-head app-avatar')!
        .parentElement!.parentElement!.getAnimations();
    const inFlight = { ...PROFILE, username: 'stranger' };
    flight.leaveFor(inFlight, new Map([['picture', swap]]));
    await userEvent.click(swap);
    await waitFor(() => expect(flights()).not.toHaveLength(0));
    await userEvent.click(swap);
    await canvas.findByRole('heading', { name: 'Zytronik' });
    await userEvent.click(swap);
    await canvas.findByRole('heading', { name: 'stranger' });
    await expect(flight.arrivalAt('stranger')).toBeNull();
  },
};
export const FliesHomeOnlyToWhereItWasOpened: Story = {
  decorators: [
    storyApp({
      api: API,
      init: () => {
        flight = inject(ProfileFlight);
        router = inject(Router);
        inject(RankedStore);
      },
    }),
  ],
  play: async ({ canvas, step }) => {
    const picture = await canvas.findByRole('heading', { name: 'Zytronik' });
    const openOn = async (page: string, isTheBadge = false): Promise<void> => {
      await goTo(page);
      flight.openedAt(picture, 'Zytronik', { picture: undefined, isTheBadge });
      flight.leaveFor(PROFILE, new Map());
    };
    const fliesHomeTo = async (page: string): Promise<boolean> => {
      await goTo(page);
      return flight.flyHome('Zytronik', picture);
    };

    await step('to a name on the page it was opened from', async () => {
      await openOn('/multi/ranked');
      await expect(await fliesHomeTo('/multi/ranked')).toBe(true);
    });
    await step('from a room only to the badge', async () => {
      await openOn('/rooms/ABCD');
      await expect(await fliesHomeTo('/multi/rooms')).toBe(false);
      await openOn('/rooms/ABCD', true);
      await expect(await fliesHomeTo('/multi/rooms')).toBe(true);
    });
    await step('past a profile opened in a replay', async () => {
      await openOn('/multi/ranked');
      await openOn('/replays/game-1');
      await expect(await fliesHomeTo('/multi/ranked')).toBe(true);
    });
    await step('to the latest place, not an older one', async () => {
      await openOn('/rooms/ABCD', true);
      await openOn('/channel');
      await fliesHomeTo('/channel');
      await expect(flight.homeward()).toMatchObject({ page: '/channel', toTheBadge: false });
    });
    await step('not when a ranked match was found', async () => {
      await openOn('/multi/ranked');
      serverSends('ranked:found', MATCH_FOUND);
      await expect(await fliesHomeTo('/multi/ranked')).toBe(false);
    });
  },
};
export const NotFound: Story = {
  args: { username: 'nobody' },
  decorators: [
    storyApp({
      api: {
        'GET profiles/nobody': new ApiError(404, 'Not found'),
        'GET profiles/nobody/stats': new ApiError(404, 'Not found'),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("There's no player called nobody.")).toBeInTheDocument();
  },
};
export const TheNameStaysPutWhileLoading: Story = {
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik/stats': () => wait(600).then(() => PROFILE_STATS),
      },
    }),
  ],
  play: async ({ canvas }) => {
    const name = await canvas.findByRole('heading', { name: 'Zytronik' });
    const before = name.offsetTop;
    await canvas.findByRole('tabpanel', { name: 'Ranked' });
    await expect(name.offsetTop).toBe(before);
  },
};
export const Loading: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': PENDING, 'GET profiles/Zytronik/stats': PENDING } }),
  ],
};

export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({
      api: { ...API, 'GET profiles/Zytronik/stats': failsOnce(PROFILE_STATS) },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: /try again/i }));
    await waitFor(() =>
      expect(canvas.getByRole('tabpanel', { name: 'Ranked' })).toBeInTheDocument(),
    );
  },
};
export const Failed: Story = {
  decorators: [
    storyApp({
      api: { ...API, 'GET profiles/Zytronik/stats': new ApiError(500, 'Something went wrong.') },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button', { name: 'try again' })).toBeEnabled();
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [storyApp({ api: { ...API, 'GET profiles/Zytronik/stats': failsOnce(PENDING) } })],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
  },
};
export const OpenedFromRanked: Story = {
  decorators: [storyApp({ api: API }), openedFrom('/multi/ranked')],
  play: goesBackTo('/multi/ranked'),
};
export const OpenedFromARoom: Story = {
  decorators: [storyApp({ api: API }), openedFrom('/rooms/ABCD')],
  play: goesBackTo('/multi/rooms'),
};
export const BackFromAReplay: Story = {
  decorators: [storyApp({ api: API }), openedFrom('/solo/sprint', '/replays/12')],
  play: goesBackTo('/solo/sprint'),
};
export const OnATablet: Story = {
  ...Yourself,
  globals: ON_A_TABLET,
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('tabpanel', { name: 'Ranked' });
    const back = canvas.getByRole('link', { name: 'Back' }).getBoundingClientRect();
    const ring = canvasElement.querySelector('app-avatar')!.parentElement!.firstElementChild!;
    await waitFor(() =>
      expect(ring.getBoundingClientRect().top).toBeGreaterThan(back.bottom + RING_WIDTH),
    );
  },
};
export const NewPlayerOnATablet: Story = { ...NewPlayer, globals: ON_A_TABLET };
export const NewPlayerOnAPhone: Story = { ...NewPlayer, globals: ON_A_PHONE };
export const UnrankedOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [
    storyApp({
      api: {
        ...API,
        'GET profiles/Zytronik/stats': withRanked({ standing: UNRANKED_STANDING, places: [] }),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText('A few more matches give a rank.')).toBeInTheDocument();
  },
};
export const OnAPhone: Story = { ...Yourself, globals: ON_A_PHONE };
