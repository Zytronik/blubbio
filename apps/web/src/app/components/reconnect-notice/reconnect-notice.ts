import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { css } from 'styled-system/css';
import type { AwayPlayer } from '../../core/rooms/away-opponent';

const TICK_MS = 250;

// Over a match while the opponent is disconnected: how long they have to come back
@Component({
  selector: 'app-reconnect-notice',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root', role: 'status' },
  template: `
    <div [class]="styles.box">
      <span [class]="styles.name">{{ away().username }} disconnected.</span>
      <span>
        @if (seconds() > 0) {
          They lose the match in {{ seconds() }} s unless they reconnect.
        } @else {
          They lose the match.
        }
      </span>
    </div>
  `,
})
export class ReconnectNotice {
  readonly away = input.required<AwayPlayer>();

  private readonly now = signal(performance.now());
  protected readonly seconds = computed(() =>
    Math.max(0, Math.ceil((this.away().leavesAt - this.now()) / 1000)),
  );

  constructor() {
    const ticker = setInterval(() => this.now.set(performance.now()), TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(ticker));
  }

  protected readonly styles = {
    // Across the top, so the box can sit in the middle without margins
    root: css({
      pos: 'fixed',
      insetBlockStart: '32',
      start: '0',
      end: '0',
      zIndex: 'overlay',
      display: 'flex',
      justifyContent: 'center',
      pointerEvents: 'none',
    }),
    box: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      gap: 'field',
      p: 'stack',
      bg: 'bg.surface',
      rounded: 'md',
      shadow: 'raised',
      textStyle: 'body.default',
    }),
    name: css({ textStyle: 'body.label', color: 'status.error' }),
  };
}
