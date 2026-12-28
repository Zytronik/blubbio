import { Injector, inject } from '@angular/core';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, userEvent } from 'storybook/test';
import { GALAXY_PAGE } from '../stories/galaxy';
import { TABLET, deviceWith } from '../stories/play-device';
import { storyApp } from '../stories/story-app';
import { App } from './app';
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
