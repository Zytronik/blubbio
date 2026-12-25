import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { isGuestName, type PublicProfile } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { Avatar, type AvatarSize } from '../../ui/avatar/avatar';
import { ProfileCard } from '../profile-card/profile-card';
import { ProfileService } from '../../core/profiles/profile.service';
import { Delay } from '../../core/time/timers';
import { MenuSound } from '../../core/audio/menu-sound';

const HOVER_DELAY_MS = 300;

@Component({
  selector: 'app-player-name',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, RouterLink, ProfileCard, Avatar, NgTemplateOutlet],
  host: {
    '[class]': 'styles.root',
    '(mouseenter)': 'showSoon()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'showSoon()',
    '(focusout)': 'hide()',
  },
  template: `
    <ng-template #face>
      @if (guest()) {
        <app-avatar [url]="avatarUrl()" [size]="pictureSize()" />
      } @else {
        <a
          appMenuSound
          [routerLink]="['/u', username()]"
          tabindex="-1"
          aria-hidden="true"
          [class]="styles.face"
        >
          <app-avatar [url]="avatarUrl()" [size]="pictureSize()" />
        </a>
      }
    </ng-template>
    <span [class]="styles.row">
      @if (picture() === 'start') {
        <ng-container [ngTemplateOutlet]="face" />
      }
      <span [class]="styles.lines">
        @if (guest()) {
          <span [class]="styles.unlinked">{{ username() }}</span>
        } @else {
          <a appMenuSound [routerLink]="['/u', username()]" [class]="styles.link">{{
            username()
          }}</a>
        }
        <ng-content />
      </span>
      @if (picture() === 'end') {
        <ng-container [ngTemplateOutlet]="face" />
      }
    </span>
    @if (preview(); as profile) {
      <app-profile-card [profile]="profile" [class]="card()" />
    }
  `,
})
export class PlayerName {
  readonly username = input.required<string>();
  readonly align = input<'start' | 'end'>('start');
  readonly cardAbove = input(false);
  readonly plain = input(false);
  readonly picture = input<'none' | 'start' | 'end'>('none');
  readonly pictureSize = input<AvatarSize>('sm');
  readonly avatarUrl = input<string | null>(null);

  private readonly profiles = inject(ProfileService);
  protected readonly guest = computed(() => this.plain() || isGuestName(this.username()));
  protected readonly preview = signal<PublicProfile | null>(null);
  private readonly hover = new Delay();
  private hovering = false;

  protected readonly styles = {
    root: css({ pos: 'relative', display: 'inline-block' }),
    row: css({ display: 'inline-flex', alignItems: 'center', gap: 'field', maxW: 'full' }),
    lines: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    unlinked: css({ truncate: true }),
    link: link({ tone: 'name' }),
    face: css({ display: 'flex', flexShrink: '0' }),
  };
  private readonly cards = {
    start: css({ pos: 'absolute', start: '0', zIndex: 'overlay', w: 'panel' }),
    end: css({ pos: 'absolute', end: '0', zIndex: 'overlay', w: 'panel' }),
    above: css({ insetBlockEnd: 'token(sizes.full)' }),
  };
  protected readonly card = computed(() =>
    cx(this.cards[this.align()], this.cardAbove() && this.cards.above),
  );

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
