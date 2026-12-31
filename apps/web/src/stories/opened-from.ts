import { inject, provideAppInitializer } from '@angular/core';
import { Router } from '@angular/router';
import { applicationConfig, type StoryObj } from '@storybook/angular-vite';
import { expect, spyOn } from 'storybook/test';
import type { PassingView } from '../app/core/galaxy/galaxy';
import { WayBack } from '../app/core/navigation/way-back';

export const openedFrom = (
  page: PassingView,
  ...visited: string[]
): ReturnType<typeof applicationConfig> =>
  applicationConfig({
    providers: [
      provideAppInitializer(() => {
        const router = inject(Router);
        const wayBack = inject(WayBack);
        for (const path of visited.slice(0, -1)) wayBack.from(router.parseUrl(path), page);
        spyOn(router, 'currentNavigation').mockReturnValue({
          previousNavigation: { finalUrl: router.parseUrl(visited.at(-1)!) },
        } as ReturnType<Router['currentNavigation']>);
      }),
    ],
  });

export const goesBackTo =
  (path: string): StoryObj['play'] =>
  async ({ canvas }) => {
    const back = await canvas.findByRole<HTMLAnchorElement>('link', { name: 'Back' });
    await expect(back.pathname).toBe(path);
  };
