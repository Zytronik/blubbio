import { Injectable, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationSkipped, NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ActiveGameService } from '../game/active-game.service';

@Injectable({ providedIn: 'root' })
export class OpenProfile {
  private readonly opened = signal<string | null>(null);
  readonly shown = this.opened.asReadonly();
  private opener: HTMLElement | null = null;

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

  openOnClick(event: MouseEvent, username: string): void {
    const inANewTab = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    const opener = event.currentTarget;
    if (inANewTab || !(opener instanceof HTMLElement)) return;
    event.preventDefault();
    this.opener = opener;
    this.opened.set(username);
  }

  close(): void {
    this.opened.set(null);
    this.opener?.focus({ preventScroll: true });
  }
}
