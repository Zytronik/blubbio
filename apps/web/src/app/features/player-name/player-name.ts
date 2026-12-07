import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { isGuestName, type PublicProfile } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { Avatar } from '../../ui/avatar/avatar';
import { ProfileCard } from '../profile-card/profile-card';
import { ProfileService } from '../../core/profiles/profile.service';
import { Delay } from '../../core/time/timers';

const HOVER_DELAY_MS = 300;

@Component({
  selector: 'app-player-name',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, ProfileCard, Avatar, NgTemplateOutlet],
  host: {
    '[class]': 'styles.root',
    '(mouseenter)': 'showSoon()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'showSoon()',
    '(focusout)': 'hide()',
  },
  template: `
    <ng-template #face>
      @if (picture() === 'start') {
        <app-avatar [url]="avatarUrl()" />
      }
      <span>{{ username() }}</span>
      @if (picture() === 'end') {
        <app-avatar [url]="avatarUrl()" />
      }
    </ng-template>
    @if (guest()) {
      <span [class]="styles.plain"><ng-container [ngTemplateOutlet]="face" /></span>
    } @else {
      <a [routerLink]="['/u', username()]" [class]="styles.link">
        <ng-container [ngTemplateOutlet]="face" />
      </a>
      @if (preview(); as profile) {
        <app-profile-card [profile]="profile" [class]="cards[align()]" />
      }
    }
  `,
})
export class PlayerName {
  readonly username = input.required<string>();
  readonly align = input<'start' | 'end'>('start');
  readonly plain = input(false);
  readonly picture = input<'none' | 'start' | 'end'>('none');
  readonly avatarUrl = input<string | null>(null);

  private readonly profiles = inject(ProfileService);
  protected readonly guest = computed(() => this.plain() || isGuestName(this.username()));
  protected readonly preview = signal<PublicProfile | null>(null);
  private readonly hover = new Delay();
  private hovering = false;

  protected readonly styles = {
    root: css({ pos: 'relative', display: 'inline-block' }),
    link: cx(
      link({ tone: 'name' }),
      css({ display: 'inline-flex', alignItems: 'center', gap: 'field' }),
    ),
    plain: css({ display: 'inline-flex', alignItems: 'center', gap: 'field' }),
  };
  protected readonly cards = {
    start: css({ pos: 'absolute', start: '0', zIndex: 'overlay', w: 'panel' }),
    end: css({ pos: 'absolute', end: '0', zIndex: 'overlay', w: 'panel' }),
  };

  protected showSoon(): void {
    if (this.guest()) return;
    this.hovering = true;
    this.hover.run(HOVER_DELAY_MS, () => void this.show());
  }

  protected hide(): void {
    this.hovering = false;
    this.hover.cancel();
    this.preview.set(null);
  }

  private async show(): Promise<void> {
    const username = this.username();
    try {
      const profile = await this.profiles.get(username);
      if (this.hovering && username === this.username()) this.preview.set(profile);
    } catch {}
  }
}
