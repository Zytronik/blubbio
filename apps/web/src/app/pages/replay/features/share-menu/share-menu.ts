import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { FormButton } from '../../../../ui/form-button/form-button';
import { formatGameTime } from '../../../../core/game/format-time';
import { ToastStore } from '../../../../core/toasts/toast.store';

interface SharedPlace {
  // From 1, or null for a game of one round
  round: number | null;
  // The watched board, or null for a game of one player
  seat: number | null;
  startAt: number | null;
}

function shareUrl(gameId: string, { round, seat, startAt }: SharedPlace): string {
  const url = new URL(`/replays/${gameId}`, window.location.origin);
  if (round !== null) url.searchParams.set('round', String(round));
  if (seat !== null) url.searchParams.set('seat', String(seat));
  if (startAt !== null) url.searchParams.set('t', String(Math.floor(startAt / 1000)));
  return url.toString();
}

@Component({
  selector: 'app-share-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root', '(document:keydown.escape)': 'close($event)' },
  template: `
    <button
      type="button"
      appButton
      tone="secondary"
      size="sm"
      aria-haspopup="true"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      Share
    </button>
    @if (open()) {
      <div [class]="styles.menu" role="group" aria-label="Share this replay">
        <label [class]="styles.check">
          <input
            type="checkbox"
            [class]="styles.box"
            [checked]="fromNow()"
            (change)="fromNow.set(!fromNow())"
          />
          Start at {{ startText() }}
        </label>
        <input [class]="styles.url" readonly [value]="url()" aria-label="Link" />
        <div [class]="styles.actions">
          @if (canShare) {
            <button type="button" appButton size="sm" (click)="share()">Share…</button>
          }
          <button type="button" appButton size="sm" tone="secondary" (click)="copy()">
            Copy link
          </button>
        </div>
        <div [class]="styles.actions">
          @for (site of sites(); track site.name) {
            <a [href]="site.href" target="_blank" rel="noopener noreferrer" [class]="styles.link">
              {{ site.name }}
            </a>
          }
        </div>
      </div>
    }
  `,
})
export class ShareMenu {
  readonly gameId = input.required<string>();
  // Where the replay is now, in ms, for the start time
  readonly t = input(0);
  // The round shown, from 1; null for a game of one round
  readonly round = input<number | null>(null);
  // The board watched, so the link opens on the same side; null for a game of one player
  readonly seat = input<number | null>(null);
  readonly title = input.required<string>();
  readonly open = model(false);

  private readonly toasts = inject(ToastStore);
  protected readonly fromNow = signal(false);
  protected readonly canShare = typeof navigator.share === 'function';

  protected readonly startText = computed(() => formatGameTime(this.t()).replace(/\.\d+$/, ''));
  protected readonly url = computed(() =>
    shareUrl(this.gameId(), {
      round: this.round(),
      seat: this.seat(),
      startAt: this.fromNow() ? this.t() : null,
    }),
  );
  protected readonly sites = computed(() => {
    const url = encodeURIComponent(this.url());
    const title = encodeURIComponent(this.title());
    return [
      { name: 'X', href: `https://x.com/intent/post?url=${url}&text=${title}` },
      { name: 'Reddit', href: `https://www.reddit.com/submit?url=${url}&title=${title}` },
      { name: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    ];
  });

  protected readonly styles = {
    root: css({ pos: 'relative', display: 'flex', flexDir: 'column', alignItems: 'flex-end' }),
    menu: css({
      pos: 'absolute',
      // Below the button, where it would be in the flow
      end: '0',
      zIndex: 'overlay',
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      w: 'panel',
      p: 'stack',
      bg: 'bg.raised',
      rounded: 'md',
    }),
    check: css({ display: 'flex', alignItems: 'center', gap: 'field', textStyle: 'body.default' }),
    box: css({ w: 'spinner', h: 'spinner', accentColor: 'accent.default', cursor: 'pointer' }),
    url: css({
      w: 'full',
      px: '8',
      py: '4',
      bg: 'bg.input',
      color: 'fg.muted',
      border: 'none',
      rounded: 'sm',
      textStyle: 'body.small',
    }),
    actions: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'stack' }),
    link: link(),
  };

  protected async share(): Promise<void> {
    try {
      await navigator.share({ title: this.title(), url: this.url() });
      this.open.set(false);
    } catch {
      // Closed without sharing
    }
  }

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.url());
      this.toasts.success('Link copied.');
      this.open.set(false);
    } catch {
      this.toasts.error("The link couldn't be copied. Select it and copy it yourself.");
    }
  }

  // Taken here, so the key doesn't also leave the replay.
  protected close(event: Event): void {
    if (!this.open()) return;
    event.preventDefault();
    this.open.set(false);
  }
}
