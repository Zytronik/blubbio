import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { USERNAME_MAX_LENGTH } from '@blubbio/shared';
import {
  moduleMetadata,
  type Meta,
  type StoryContext,
  type StoryObj,
} from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  GALAXY_PAGE,
  IN_A_LOW_WINDOW,
  ON_A_PHONE,
  ON_A_PHONE_SIDEWAYS,
  ON_A_TABLET,
  ON_A_TABLET_SIDEWAYS,
  smallestGap,
} from '../../../stories/galaxy';
import { failsOnce, startOver } from '../../../stories/fails-once';
import { NO_FRIENDS, PROFILE, PROFILE_RECORDS, STANDING } from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { withToaster } from '../../../stories/toaster';
import { FriendsStore } from '../../core/channel/friends.store';
import { dialogOpen } from '../../core/navigation/back-key';
import { OpenProfile } from '../../core/profiles/open-profile';
import { ProfileFlight } from '../../core/profiles/profile-flight';
import { PlayerName } from '../player-name/player-name';
import { ProfilePreview } from './profile-preview';

@Component({
  selector: 'app-name-with-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerName, ProfilePreview],
  template: `
    <div style="padding: 120px"><app-player-name username="simitomorrow" /></div>
    @if (openProfile.shown(); as username) {
      <app-profile-preview [username]="username" />
    }
  `,
})
class NameWithPreview {
  protected readonly openProfile = inject(OpenProfile);
}

const LONG_NAME = 'W'.repeat(USERNAME_MAX_LENGTH);
const RANKED = { ...PROFILE, username: 'simitomorrow', ranked: STANDING };
const LOADED = {
  'GET profiles/simitomorrow': RANKED,
  'GET profiles/simitomorrow/records': PROFILE_RECORDS,
};
const signedIn = storyApp({
  session: 'admin',
  api: { ...LOADED, 'GET friends': NO_FRIENDS },
  init: () => inject(FriendsStore).load(),
});

const meta: Meta<ProfilePreview> = {
  title: 'Features/Profile preview',
  component: ProfilePreview,
  parameters: GALAXY_PAGE,
  decorators: withToaster,
  args: { username: 'simitomorrow' },
  render: (args) => ({
    props: args,
    template: `<app-profile-preview [username]="username" />`,
  }),
};
export default meta;

type Story = StoryObj<ProfilePreview>;

const nothingTouches: Story['play'] = async ({ canvas }) => {
  const parts = [
    await canvas.findByText(/Joined December 2026/),
    ...within(canvas.getByRole('list')).getAllByRole('listitem'),
    canvas.getByRole('link', { name: 'View profile' }),
  ];
  await expect(parts).toHaveLength(6);
  await waitFor(() => expect(smallestGap(parts)).toBeGreaterThan(0));
  const dialog = canvas.getByRole('dialog');
  await expect(dialog.scrollWidth).toBe(dialog.clientWidth);
};

const backIsAtTheBottom: Story['play'] = async ({ canvas }) => {
  const panel = canvas.getByRole('dialog').firstElementChild!.getBoundingClientRect();
  const back = canvas.getByRole('button', { name: 'Back' }).getBoundingClientRect();
  await expect(panel.bottom - back.bottom).toBeLessThan(panel.height / 8);
};

export const Someone: Story = {
  decorators: [signedIn],
  play: async (context) => {
    await nothingTouches(context);
    const { canvas } = context;
    await expect(canvas.getByRole('link', { name: 'View profile' })).toHaveAttribute(
      'href',
      expect.stringMatching(/\/u\/simitomorrow$/),
    );
    await expect(await canvas.findByRole('button', { name: /friend/ })).toBeEnabled();
  },
};
export const Admin: Story = {
  decorators: [
    storyApp({
      api: {
        ...LOADED,
        'GET profiles/simitomorrow': { ...RANKED, isAdmin: true },
      },
    }),
  ],
  play: async (context) => {
    await nothingTouches(context);
    await waitFor(() => expect(context.canvas.getByText('Admin')).toBeVisible());
  },
};
export const AdminOnAPhone: Story = { ...Admin, globals: ON_A_PHONE };
export const AdminOnAPhoneSideways: Story = { ...Admin, globals: ON_A_PHONE_SIDEWAYS };
export const AdminWithALongName: Story = {
  args: { username: LONG_NAME },
  decorators: [
    storyApp({
      api: {
        [`GET profiles/${LONG_NAME}`]: { ...RANKED, username: LONG_NAME, isAdmin: true },
        [`GET profiles/${LONG_NAME}/records`]: PROFILE_RECORDS,
      },
    }),
  ],
  play: async (context) => {
    await nothingTouches(context);
    const { canvas } = context;
    const named = [canvas.getByRole('heading'), canvas.getByText('Admin')];
    await waitFor(() => expect(smallestGap(named)).toBeGreaterThan(0));
  },
};
export const AdminWithALongNameOnAPhone: Story = { ...AdminWithALongName, globals: ON_A_PHONE };
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest', api: LOADED })],
  play: async ({ canvas }) => {
    const shown = await canvas.findByRole('link', { name: 'View profile' });
    await waitFor(() => expect(shown).toBeVisible());
    await expect(canvas.queryByRole('button', { name: /friend/ })).toBeNull();
  },
};
export const NothingPlayedYet: Story = {
  decorators: [
    storyApp({
      api: {
        [`GET profiles/${LONG_NAME}`]: {
          ...PROFILE,
          username: LONG_NAME,
          avatarUrl: null,
        },
        [`GET profiles/${LONG_NAME}/records`]: {
          bests: { sprint: null, highscore: null, survival: null },
          playtimeMs: 0,
          country: null,
        },
      },
    }),
  ],
  args: { username: LONG_NAME },
  play: async ({ canvas }) => {
    await canvas.findByText('Unranked');
    await canvas.findByText('0 min played');
    await expect(canvas.getAllByText('–')).toHaveLength(3);
    await expect(canvas.queryByText('Global')).toBeNull();
  },
};
export const ShortNameWithoutACountry: Story = {
  decorators: [
    storyApp({
      api: {
        'GET profiles/gainz': { ...PROFILE, username: 'gainz', avatarUrl: null },
        'GET profiles/gainz/records': {
          bests: {
            sprint: null,
            highscore: null,
            survival: { result: 318_020, globalPlace: 3, nationalPlace: null },
          },
          playtimeMs: 318_020,
          country: null,
        },
      },
    }),
  ],
  args: { username: 'gainz' },
  play: async ({ canvas }) => {
    await canvas.findByText('#3');
    await expect(canvas.queryByText('National')).toBeNull();
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { ...LOADED, 'GET profiles/simitomorrow/records': PENDING } })],
  play: backIsAtTheBottom,
};
export const NotLoaded: Story = {
  decorators: [
    storyApp({
      api: {
        ...LOADED,
        'GET profiles/simitomorrow/records': new ApiError(500, 'Something broke.'),
      },
    }),
  ],
  play: async (context) => {
    const { canvas } = context;
    const shown = await canvas.findByRole('button', { name: 'try again' });
    await waitFor(() => expect(shown).toBeVisible());
    await backIsAtTheBottom(context);
  },
};
export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({
      api: { ...LOADED, 'GET profiles/simitomorrow/records': failsOnce(PROFILE_RECORDS) },
    }),
  ],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await waitFor(() => userEvent.click(retry));
    await canvas.findByText('42 h played');
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({ api: { ...LOADED, 'GET profiles/simitomorrow/records': failsOnce(PENDING) } }),
  ],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await waitFor(() => userEvent.click(retry));
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
  },
};
export const NoSuchPlayer: Story = {
  decorators: [storyApp({ api: {} })],
  play: async (context) => {
    const { canvas } = context;
    const shown = await canvas.findByText("There's no player called simitomorrow.");
    await waitFor(() => expect(shown).toBeVisible());
    await expect(canvas.queryByRole('link', { name: 'View profile' })).toBeNull();
    await backIsAtTheBottom(context);
  },
};
export const OnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [signedIn],
  play: nothingTouches,
};
export const OnAPhoneSideways: Story = {
  globals: ON_A_PHONE_SIDEWAYS,
  decorators: [signedIn],
  play: async (context) => {
    await nothingTouches(context);
    const dialog = context.canvas.getByRole('dialog');
    await expect(dialog.scrollHeight).toBe(dialog.clientHeight);
  },
};
export const OnATablet: Story = {
  globals: ON_A_TABLET,
  decorators: [signedIn],
  play: nothingTouches,
};
export const OnATabletSideways: Story = {
  globals: ON_A_TABLET_SIDEWAYS,
  decorators: [signedIn],
  play: nothingTouches,
};
export const InALowWindow: Story = {
  globals: IN_A_LOW_WINDOW,
  decorators: [signedIn],
  play: nothingTouches,
};
export const ViewProfileOnThatProfile: Story = {
  decorators: [signedIn, moduleMetadata({ imports: [NameWithPreview] })],
  render: () => ({ template: '<app-name-with-preview />' }),
  play: async ({ canvas }) => {
    const viewProfile = async (): Promise<void> => {
      await userEvent.click(await canvas.findByRole('link', { name: 'simitomorrow' }));
      await userEvent.click(await canvas.findByRole('link', { name: 'View profile' }));
      await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    };
    await viewProfile();
    await viewProfile();
  },
};
let flight: ProfileFlight;
const takesOff = storyApp({
  session: 'guest',
  api: LOADED,
  init: () => {
    flight = inject(ProfileFlight);
  },
});
const partsInFlight = async (canvas: StoryContext['canvas']): Promise<string[]> => {
  await userEvent.click(await canvas.findByRole('link', { name: 'View profile' }));
  return [...(flight.arrivalAt('simitomorrow')?.from.keys() ?? [])].toSorted();
};
export const PartsFlyToTheProfile: Story = {
  decorators: [takesOff],
  play: async ({ canvas }) => {
    const parts = ['highscore', 'name', 'picture', 'ranked', 'sprint', 'survival'];
    await expect(await partsInFlight(canvas)).toEqual(parts);
  },
};
export const OnlyThePictureFliesOnAPhone: Story = {
  globals: ON_A_PHONE,
  decorators: [takesOff],
  play: async ({ canvas }) => {
    await expect(await partsInFlight(canvas)).toEqual(['picture']);
  },
};
export const OpenedFromAName: Story = {
  decorators: [signedIn, moduleMetadata({ imports: [NameWithPreview] })],
  render: () => ({ template: '<app-name-with-preview />' }),
  play: async ({ canvas }) => {
    const name = await canvas.findByRole('link', { name: 'simitomorrow' });
    await userEvent.click(name);
    await waitFor(() => expect(canvas.getByRole('dialog')).toHaveFocus());
    const dialog = canvas.getByRole('dialog');
    await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe('1'));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => {
      const opacity = Number(getComputedStyle(dialog).opacity);
      return expect(dialog.isConnected && opacity > 0 && opacity < 0.9).toBe(true);
    });
    await expect(dialogOpen()).toBe(false);
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    await expect(name).toHaveFocus();
    await userEvent.click(name);
    await userEvent.click(await canvas.findByRole('button', { name: 'Back' }));
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    await userEvent.click(name);
    await userEvent.click(await canvas.findByRole('dialog'));
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
};
