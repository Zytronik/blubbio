import { Injector, inject } from '@angular/core';
import { Router } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { AFTER_THE_FLIGHT, GALAXY_PAGE } from '../stories/galaxy';
import { TABLET, deviceWith } from '../stories/play-device';
import { SESSIONS } from '../stories/sample-data';
import { ApiError, storyApp } from '../stories/story-app';
import { App } from './app';
import { routes } from './app.routes';
import { AuthStore } from './core/auth/auth.store';
import { clearGuestSession, saveGuestSession } from './core/auth/guest-session';
import { Galaxy } from './core/galaxy/galaxy';
import { PlayDevice } from './core/game/play-device';

let injector: Injector;
const signedIn = [storyApp({ init: () => void (injector = inject(Injector)) })];

const meta: Meta<App> = {
  title: 'App shell',
  component: App,
  parameters: GALAXY_PAGE,
};
export default meta;

export const AKeyPressedOnAnyPageCounts: StoryObj<App> = {
  decorators: signedIn,
  beforeEach: () => deviceWith(TABLET),
  play: async () => {
    await userEvent.keyboard('{ArrowRight}');
    await expect(injector.get(PlayDevice).canPlay()).toBe(true);
  },
};

export const APageShowsAsAWholeAfterAProfile: StoryObj<App> = {
  decorators: signedIn,
  play: async ({ canvasElement }) => {
    const shell = canvasElement.querySelector<HTMLElement>('app-root')!;
    const galaxy = injector.get(Galaxy);
    galaxy.show('ranked');
    galaxy.show('profile');
    await waitFor(() => expect(shell.style.getPropertyValue('--longest-wait')).toBe(''));
    galaxy.show('ranked');
    await waitFor(() => expect(shell.style.getPropertyValue('--longest-wait')).toBe('180ms'));
    galaxy.show('multi');
    await waitFor(() => expect(shell.style.getPropertyValue('--longest-wait')).toBe(''));
  },
};

const openedAt = (
  page: string,
  refresh: unknown = SESSIONS.user,
): ReturnType<typeof storyApp>[] => [
  storyApp({
    session: null,
    api: { 'POST auth/refresh': refresh },
    init: async () => {
      injector = inject(Injector);
      const router = inject(Router);
      router.resetConfig(routes);
      await router.navigateByUrl(page, { skipLocationChange: true });
    },
  }),
];

const staysSignedIn: StoryObj<App>['play'] = async ({ canvas }) => {
  const bell = await canvas.findByRole('link', { name: 'Notifications' }, AFTER_THE_FLIGHT);
  await waitFor(() => expect(bell).toBeVisible(), AFTER_THE_FLIGHT);
};

export const TheStartAddressOpensTheStartMenu: StoryObj<App> = {
  decorators: openedAt('/'),
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'Start menu' }, AFTER_THE_FLIGHT);
  },
};

export const StaysSignedInOnTheDesktopAppPage: StoryObj<App> = {
  decorators: openedAt('/download'),
  play: staysSignedIn,
};
export const StaysSignedInOnTheWiki: StoryObj<App> = {
  decorators: openedAt('/wiki'),
  play: staysSignedIn,
};
export const StaysSignedInOnAWikiPage: StoryObj<App> = {
  decorators: openedAt('/wiki/glossary'),
  play: staysSignedIn,
};
export const StaysSignedInOnThePatchNotes: StoryObj<App> = {
  decorators: openedAt('/patch-notes'),
  play: staysSignedIn,
};

const HOUR_MS = 3_600_000;

function guestUntil(end: number): () => () => void {
  const accessToken = `head.${btoa(JSON.stringify({ exp: end / 1000 }))}.signature`;
  return () => {
    saveGuestSession({ ...SESSIONS.guest, accessToken });
    return clearGuestSession;
  };
}

export const AGuestStaysSignedInOnTheWiki: StoryObj<App> = {
  decorators: openedAt('/wiki', new ApiError(401, 'Not logged in.')),
  beforeEach: guestUntil(Date.now() + HOUR_MS),
  play: async () => {
    await waitFor(() => expect(injector.get(AuthStore).isGuest()).toBe(true));
  },
};
export const AGuestWhoseTimeIsUpReadsTheWikiAsAVisitor: StoryObj<App> = {
  decorators: openedAt('/wiki', new ApiError(401, 'Not logged in.')),
  beforeEach: guestUntil(Date.now() - HOUR_MS),
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { level: 1 }, AFTER_THE_FLIGHT);
    await waitFor(() => expect(injector.get(AuthStore).status()).toBe('anonymous'));
  },
};

let refreshes = 0;

const answersTheSecondTime = (): unknown =>
  refreshes++ === 0 ? new ApiError(503, 'Down for a moment.') : SESSIONS.user;

const noRefreshesYet = (): void => {
  refreshes = 0;
};

export const SignsInOnceTheServerIsBack: StoryObj<App> = {
  decorators: openedAt('/wiki', answersTheSecondTime),
  beforeEach: noRefreshesYet,
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { level: 1 }, AFTER_THE_FLIGHT);
    await waitFor(() => expect(refreshes).toBe(1));
    await injector.get(Router).navigateByUrl('/', { skipLocationChange: true });
    await canvas.findByRole('heading', { name: 'Start menu' }, AFTER_THE_FLIGHT);
  },
};

export const OpensTheLinkOnceTheServerIsBack: StoryObj<App> = {
  decorators: openedAt('/multi/ranked', answersTheSecondTime),
  beforeEach: noRefreshesYet,
  play: async ({ canvas }) => {
    await canvas.findByRole('heading', { name: 'ranked' }, AFTER_THE_FLIGHT);
  },
};
