import { inject, provideAppInitializer } from '@angular/core';
import {
  applicationConfig,
  type Meta,
  type StoryContext,
  type StoryObj,
} from '@storybook/angular-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { css } from 'styled-system/css';
import { failsOnce, startOver } from '../../../stories/fails-once';
import { ON_A_PHONE, sameHeight, smallestGap } from '../../../stories/galaxy';
import {
  LONG_NAMED_ADMIN,
  NOTICES,
  PROFILE,
  STANDING,
  UNRANKED_STANDING,
} from '../../../stories/sample-data';
import { ApiError, PENDING, storyApp } from '../../../stories/story-app';
import { Galaxy } from '../../core/galaxy/galaxy';
import { OpenProfile } from '../../core/profiles/open-profile';
import { ProfileFlight } from '../../core/profiles/profile-flight';
import { PlayerBadge } from './player-badge';

let galaxy: Galaxy | undefined;

const RANKED = { ...PROFILE, ranked: STANDING };

const meta: Meta<PlayerBadge> = {
  title: 'Features/Player badge',
  component: PlayerBadge,
  decorators: [
    applicationConfig({
      providers: [
        provideAppInitializer(() => {
          galaxy = inject(Galaxy);
          galaxy.show('start');
        }),
      ],
    }),
  ],
  render: () => ({
    props: { space: css({ pos: 'relative', minH: 'practiceBoard', bg: 'bg.canvas' }) },
    template: `<div data-galaxy [class]="space"><app-player-badge /></div>`,
  }),
};
export default meta;

type Story = StoryObj<PlayerBadge>;

let openProfile: OpenProfile;
let flight: ProfileFlight;

async function hasOneHeight({
  canvas,
  canvasElement,
}: Pick<StoryContext, 'canvas' | 'canvasElement'>): Promise<void> {
  await canvas.findByText(new RegExp(String(STANDING.rating)));
  const badge = canvas.getByRole('link', { name: 'Your profile' }).parentElement!;
  await sameHeight([canvas.getByRole('link', { name: 'Notifications' }), badge]);
  await expect(badge.scrollHeight).toBeLessThanOrEqual(badge.clientHeight);
  const picture = canvasElement.querySelector('app-avatar')!;
  await expect(picture.getBoundingClientRect().height).toBeLessThan(badge.clientHeight);
}

export const Ranked: Story = {
  decorators: [
    storyApp({
      api: { 'GET profiles/Zytronik': RANKED },
      init: () => {
        openProfile = inject(OpenProfile);
      },
    }),
  ],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(new RegExp(String(STANDING.rating)));
    await expect(canvas.getByRole('link', { name: 'Notifications' })).toBeInTheDocument();
    const profile = canvas.getByRole('link', { name: 'Your profile' });
    await expect(profile).toHaveAttribute('href', expect.stringMatching(/\/u\/Zytronik$/));
    const picture = canvasElement.querySelector('app-avatar')?.getBoundingClientRect();
    const { x, y } = picture ?? new DOMRect();
    await expect(document.elementFromPoint(x + 20, y + 20)).toBe(profile);
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    profile.dispatchEvent(click);
    await expect(click.defaultPrevented).toBe(true);
    await expect(openProfile.shown()).toBe('Zytronik');
  },
};
export const Unranked: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': { ...PROFILE, ranked: UNRANKED_STANDING } } }),
  ],
  play: async ({ canvas }) => {
    await canvas.findByText('Unranked');
  },
};
export const Admin: Story = {
  decorators: [storyApp({ session: 'admin', api: { 'GET profiles/Zytronik': RANKED } })],
  play: hasOneHeight,
};
export const LargeBrowserText: Story = {
  ...Admin,
  beforeEach: () => {
    document.documentElement.style.fontSize = '24px';
    return () => document.documentElement.style.removeProperty('font-size');
  },
};
export const LongNameOnAPhone: Story = {
  globals: ON_A_PHONE,
  parameters: { layout: 'fullscreen' },
  decorators: [
    storyApp({
      session: LONG_NAMED_ADMIN,
      api: { [`GET profiles/${LONG_NAMED_ADMIN.user.username}`]: RANKED },
    }),
  ],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(new RegExp(String(STANDING.rating)));
    const picture = canvasElement.querySelector('app-avatar img')?.getBoundingClientRect();
    await expect(picture?.width).toBeCloseTo(picture?.height ?? 0, 0);
    await hasOneHeight({ canvas, canvasElement });
    const bell = canvas.getByRole('link', { name: 'Notifications' });
    await waitFor(() => expect(bell.getBoundingClientRect().left).toBeGreaterThanOrEqual(0));
    const profile = canvas.getByRole('link', { name: 'Your profile' });
    await waitFor(() =>
      expect(profile.getBoundingClientRect().right).toBeLessThanOrEqual(innerWidth),
    );
  },
};
export const Guest: Story = {
  decorators: [storyApp({ session: 'guest' })],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'make an account' });
    await expect(canvas.queryByRole('link')).toBeNull();
  },
};
const isRound = async (mark: HTMLElement): Promise<void> => {
  const { width, height } = mark.getBoundingClientRect();
  await expect(width).toBeCloseTo(height, 0);
};

export const UnreadNotifications: Story = {
  decorators: [
    storyApp({ api: { 'GET profiles/Zytronik': RANKED, 'GET notifications': NOTICES } }),
  ],
  play: async ({ canvas }) => {
    await isRound(
      within(await canvas.findByRole('link', { name: 'Notifications (1)' })).getByText('1'),
    );
  },
};
export const NotificationsNotLoaded: Story = {
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik': RANKED,
        'GET notifications': new ApiError(503, 'Back soon.'),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await isRound(
      within(await canvas.findByRole('link', { name: "Notifications (couldn't load)" })).getByText(
        '!',
      ),
    );
  },
};
export const Loading: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': PENDING } })],
  play: async ({ canvas }) => {
    await canvas.findByText('Loading your rank');
  },
};

export const NotLoaded: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': new ApiError(503, 'Back soon.') } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
  },
};
export const LoadedOnTheSecondTry: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik': failsOnce(RANKED),
      },
    }),
  ],
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'try again' }));
    await canvas.findByText(new RegExp(String(STANDING.rating)));
  },
};
export const LoadedOnReturn: Story = {
  beforeEach: startOver,
  decorators: LoadedOnTheSecondTry.decorators,
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'try again' });
    galaxy?.show('welcome');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'try again' })).toBeNull());
    galaxy?.show('start');
    await canvas.findByText(new RegExp(String(STANDING.rating)));
  },
};
export const TryingAgain: Story = {
  beforeEach: startOver,
  decorators: [
    storyApp({
      api: {
        'GET profiles/Zytronik': failsOnce(PENDING),
      },
    }),
  ],
  play: async ({ canvas }) => {
    const retry = await canvas.findByRole('button', { name: 'try again' });
    await userEvent.click(retry);
    await waitFor(() => expect(retry).toHaveAttribute('aria-busy', 'true'));
    await expect(retry).toHaveFocus();
  },
};
export const RoomForBackOnAPhone: Story = {
  globals: ON_A_PHONE,
  parameters: { layout: 'fullscreen' },
  decorators: [storyApp({ session: 'admin', api: { 'GET profiles/Zytronik': RANKED } })],
  play: async ({ canvas }) => {
    galaxy?.show('solo');
    await canvas.findByText(new RegExp(String(STANDING.rating)));
    await waitFor(() => expect(canvas.getByText('Admin')).toHaveStyle({ display: 'none' }));
    const bell = canvas.getByRole('link', { name: 'Notifications' });
    await waitFor(() => expect(bell).toBeVisible());
  },
};
export const PictureOnItsWay: Story = {
  decorators: [
    storyApp({
      api: { 'GET profiles/Zytronik': RANKED },
      init: () => {
        flight = inject(ProfileFlight);
      },
    }),
  ],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText(new RegExp(String(STANDING.rating)));
    const picture = canvasElement.querySelector<HTMLElement>('app-avatar')!;
    await expect(picture).toHaveStyle({ opacity: '1' });
    await userEvent.click(canvas.getByRole('link', { name: 'Your profile' }));
    flight.leaveFor(PROFILE, new Map());
    flight.flyHome('Zytronik', picture);
    await waitFor(() => expect(picture).toHaveStyle({ opacity: '0' }));
  },
};
export const NoBellOnTheNotifications: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': RANKED } })],
  play: async ({ canvas }) => {
    const bell = await canvas.findByRole('link', { name: 'Notifications' });
    const name = canvas.getByRole('link', { name: 'Your profile' });
    await waitFor(() => expect(bell).toBeVisible());
    const apart = (): number => smallestGap([bell, name.parentElement!]);
    const before = apart();
    galaxy?.show('notifications');
    await waitFor(() => expect(bell).not.toBeVisible());
    await expect(name).toBeVisible();
    await expect(apart()).toBeCloseTo(before, 0);
    galaxy?.show('start');
    await waitFor(() => expect(bell).toBeVisible());
  },
};
export const GoneOnAProfile: Story = {
  decorators: [storyApp({ api: { 'GET profiles/Zytronik': RANKED } })],
  play: async ({ canvas }) => {
    await canvas.findByRole('link', { name: 'Your profile' });
    galaxy?.show('profile');
    await waitFor(() => expect(canvas.queryByRole('link')).toBeNull());
  },
};
