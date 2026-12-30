import { Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationSkipped, NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ActiveGameService } from '../game/active-game.service';
import { type Opener, ProfileFlight } from './profile-flight';

@Injectable({ providedIn: 'root' })
export class OpenProfile {
  private readonly flight = inject(ProfileFlight);
  private readonly opened = signal<string | null>(null);
  readonly shown = this.opened.asReadonly();

  constructor() {
    const { playing } = inject(ActiveGameService);
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationStart || event instanceof NavigationSkipped),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.opened.set(null));
    effect(() => {
      if (playing()) this.opened.set(null);
    });
  }

  openOnClick(event: MouseEvent, username: string, opener: Opener): void {
    if (opensANewTab(event)) return;
    event.preventDefault();
    if (event.currentTarget instanceof Element) {
      this.flight.openedAt(event.currentTarget, username, opener);
    }
    this.opened.set(username);
  }

  close(): void {
    this.opened.set(null);
  }
}

export function opensANewTab(click: MouseEvent): boolean {
  return click.ctrlKey || click.metaKey || click.shiftKey || click.altKey;
}
