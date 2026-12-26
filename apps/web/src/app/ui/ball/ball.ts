import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { css } from 'styled-system/css';

@Component({
  selector: 'app-ball',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <svg viewBox="0 0 100 100" aria-hidden="true" [class]="styles.ball">
      <rect width="100" height="100" fill="currentColor" />
      <rect width="100" height="100" [class]="styles.shade" />
      <circle cx="42" cy="40" r="52" fill="currentColor" />
      <ng-content />
      @if (underText()) {
        <circle cx="27" cy="15" r="4.5" [class]="styles.shine" />
      } @else {
        <circle cx="30" cy="27" r="7.5" [class]="styles.shine" />
      }
    </svg>
  `,
})
export class Ball {
  readonly underText = input(false, { transform: booleanAttribute });

  protected readonly styles = {
    root: css({ display: 'block', pos: 'relative', w: 'full', h: 'full' }),
    ball: css({ display: 'block', w: 'full', h: 'full', rounded: 'full', overflow: 'hidden' }),
    shade: css({ fill: 'sky.shade' }),
    shine: css({ fill: 'sky.shine' }),
  };
}
