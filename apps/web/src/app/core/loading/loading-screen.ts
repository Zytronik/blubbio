import { ApplicationRef, inject } from '@angular/core';
import { NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { DEVTOOLS_WINDOW } from '../devtools/devtools-link';
import { GameLoader } from '../game/game-loader';

const SHORTEST_SHOWN_MS = 800;
const LONGEST_WAIT_MS = 10_000;
const FADE_MS = 350;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function documentLoaded(): Promise<unknown> {
  return document.readyState === 'complete'
    ? Promise.resolve()
    : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
}

export async function leaveLoadingScreen(): Promise<void> {
  const screen = document.getElementById('loading-screen');
  if (!screen) return;
  screen.classList.add('loaded');
  await screen.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: 'forwards' }).finished;
  screen.remove();
}

export async function showFirstPageOnceLoaded(): Promise<void> {
  const app = inject(ApplicationRef);
  const game = inject(GameLoader);
  const firstPage = firstValueFrom(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd || event instanceof NavigationError),
    ),
  ).then(() => app.whenStable());
  const styles = documentLoaded();
  const playable = window.name === DEVTOOLS_WINDOW ? styles : styles.then(() => game.load());
  await Promise.race([
    Promise.allSettled([firstPage, playable, wait(SHORTEST_SHOWN_MS - performance.now())]),
    wait(LONGEST_WAIT_MS),
  ]);
  await leaveLoadingScreen();
}
