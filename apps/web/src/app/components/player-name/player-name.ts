import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { isGuestName, type PublicProfile } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { ProfileCard } from '../profile-card/profile-card';
import { ProfileService } from '../../core/profiles/profile.service';

const HOVER_DELAY_MS = 300;

@Component({
  selector: 'app-player-name',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProfileCard],
  host: {
    '[class]': 'styles.root',
    '(mouseenter)': 'showSoon()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'showSoon()',
    '(focusout)': 'hide()',
  },
  template: `
    @if (guest()) {
      <span>{{ username() }}</span>
    } @else {
      <a [routerLink]="['/u', username()]" [class]="styles.link">{{ username() }}</a>
      @if (preview(); as profile) {
        <app-profile-card [profile]="profile" [class]="cards[align()]" />
      }
    }
  `,
})
export class PlayerName {
  readonly username = input.required<string>();
  readonly align = input<'start' | 'end'>('start');
  // Guests' and deleted players' names: no profile to link to
  readonly plain = input(false);

  private readonly profiles = inject(ProfileService);
  protected readonly guest = computed(() => this.plain() || isGuestName(this.username()));
  protected readonly preview = signal<PublicProfile | null>(null);
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected readonly styles = {
    root: css({ pos: 'relative', display: 'inline-block' }),
    link: link({ tone: 'name' }),
  };
  protected readonly cards = {
    start: css({ pos: 'absolute', start: '0', zIndex: 'overlay', w: 'panel' }),
    end: css({ pos: 'absolute', end: '0', zIndex: 'overlay', w: 'panel' }),
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected showSoon(): void {
    if (this.guest()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.show(), HOVER_DELAY_MS);
  }

  protected hide(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.preview.set(null);
  }

  private async show(): Promise<void> {
    const username = this.username();
    try {
      const profile = await this.profiles.get(username);
      // Still hovering the same name: the mouse may have left while it loaded.
      if (this.timer !== undefined && username === this.username()) this.preview.set(profile);
    } catch {
      // No card then; the link still works.
    }
  }
}
