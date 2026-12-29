import { Injector, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { GALAXY_PAGE } from '../stories/galaxy';
import { TABLET, deviceWith } from '../stories/play-device';
import { storyApp } from '../stories/story-app';
import { App } from './app';
import { Galaxy } from './core/galaxy/galaxy';
import { PlayDevice } from './core/game/play-device';

let injector: Injector;

const meta: Meta<App> = {
  title: 'App shell',
  component: App,
  parameters: GALAXY_PAGE,
  decorators: [storyApp({ init: () => void (injector = inject(Injector)) })],
};
export default meta;

export const AKeyPressedOnAnyPageCounts: StoryObj<App> = {
  beforeEach: () => deviceWith(TABLET),
  play: async () => {
    await userEvent.keyboard('{ArrowRight}');
    await expect(injector.get(PlayDevice).canPlay()).toBe(true);
  },
};

export const APageShowsAsAWholeAfterAProfile: StoryObj<App> = {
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
