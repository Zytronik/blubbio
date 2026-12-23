import { PendingTasks, inject } from '@angular/core';
import { Router } from '@angular/router';
import type { Meta, StoryObj } from '@storybook/angular-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';
import { GameLoader } from '../app/core/game/game-loader';
import { showFirstPageOnceLoaded } from '../app/core/loading/loading-screen';
import { wait } from '../app/core/time/timers';
import indexHtml from '../index.html?raw';
import { storyApp } from './story-app';

const page = new DOMParser().parseFromString(indexHtml, 'text/html');

function loadingScreen(extraCss = ''): HTMLElement {
  const host = document.createElement('div');
  const style = document.createElement('style');
  style.textContent = `${page.querySelector('head style')?.textContent ?? ''}${extraCss}`;
  const screen = page.getElementById('loading-screen');
  if (screen) host.append(style, screen.cloneNode(true));
  return host;
}

const meta: Meta = {
  title: 'App/Loading screen',
  parameters: { layout: 'fullscreen' },
  tags: ['!autodocs'],
  render: () => ({ template: '<div id="page"></div>' }),
};
export default meta;

type Story = StoryObj;

export const Loading: Story = {
  play: async ({ canvasElement, canvas }) => {
    canvasElement.append(loadingScreen());
    await expect(canvas.getByRole('status', { name: 'Loading blubb.io' })).toBeVisible();
    await expect(canvas.getByText(/taking a while/)).not.toBeVisible();
  },
};

export const TakingAWhile: Story = {
  play: async ({ canvasElement, canvas }) => {
    canvasElement.append(loadingScreen('#loading-screen .slow { animation-delay: 0s }'));
    await waitFor(() => expect(canvas.getByText(/taking a while/)).toBeVisible());
  },
};

let game: GameLoader | null = null;
let left: Promise<void> | null = null;
let openPage: ((open: boolean) => void) | null = null;

function showLoadingScreen(): () => void {
  const host = loadingScreen();
  document.body.append(host);
  return (): void => host.remove();
}

export const StaysUntilThePageOpens: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => {
        const session = new Promise<boolean>((resolve) => (openPage = resolve));
        inject(Router).resetConfig([
          { path: '**', canActivate: [(): Promise<boolean> => session], children: [] },
        ]);
        game = inject(GameLoader);
        left = showFirstPageOnceLoaded();
      },
    }),
  ],
  beforeEach: showLoadingScreen,
  play: async () => {
    const pressed = fn();
    document.addEventListener('keydown', pressed);
    await game?.load();
    await expect(Promise.race([left, wait(2500).then(() => 'waiting')])).resolves.toBe('waiting');
    await userEvent.keyboard('{Escape}');
    await expect(pressed).not.toHaveBeenCalled();
    openPage?.(true);
    await left;
    await expect(document.getElementById('loading-screen')).toBeNull();
    await userEvent.keyboard('{Escape}');
    await expect(pressed).toHaveBeenCalledOnce();
    document.removeEventListener('keydown', pressed);
  },
};

export const LeavesDespiteASlowRequest: Story = {
  decorators: [
    storyApp({
      session: null,
      init: (): void => {
        inject(PendingTasks).add();
        left = showFirstPageOnceLoaded();
      },
    }),
  ],
  beforeEach: showLoadingScreen,
  play: async () => {
    await left;
    await expect(document.getElementById('loading-screen')).toBeNull();
  },
};
