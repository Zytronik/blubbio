import { ApplicationRef, inject } from '@angular/core';
import { NavigationEnd, NavigationError, Router } from '@angular/router';
import { filter, firstValueFrom } from 'rxjs';
import { inDevtoolsWindow } from '../devtools/devtools-link';
import { GameLoader } from '../game/game-loader';
import { wait } from '../time/timers';
import { stylesLoaded } from './styles-loaded';

const SHORTEST_SHOWN_MS = 800;
const LONGEST_WAIT_ONCE_OPEN_MS = 2000;
const FADE_MS = 350;

function holdKey(event: KeyboardEvent): void {
  event.stopImmediatePropagation();
}

async function leaveLoadingScreen(): Promise<void> {
  const page = document.querySelector('app-root');
  page?.removeAttribute('inert');
  page?.querySelector<HTMLElement>('[autofocus]')?.focus();
  const screen = document.getElementById('loading-screen');
  if (!screen) return;
  screen.classList.add('loaded');
  await screen.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: 'forwards' }).finished;
  screen.remove();
}

export async function showFirstPageOnceLoaded(): Promise<void> {
  const app = inject(ApplicationRef);
  window.addEventListener('keydown', holdKey, { capture: true });
  const game = inDevtoolsWindow() ? null : inject(GameLoader).load();
  const pageOpen = firstValueFrom(
    inject(Router).events.pipe(
      filter((event) => event instanceof NavigationEnd || event instanceof NavigationError),
    ),
  );
  const rest = Promise.allSettled([game, pageOpen.then(() => app.whenStable())]);
  await Promise.all([
    pageOpen.then(() => Promise.race([rest, wait(LONGEST_WAIT_ONCE_OPEN_MS)])),
    stylesLoaded(),
    wait(SHORTEST_SHOWN_MS - performance.now()),
  ]);
  window.removeEventListener('keydown', holdKey, { capture: true });
  await leaveLoadingScreen();
}
