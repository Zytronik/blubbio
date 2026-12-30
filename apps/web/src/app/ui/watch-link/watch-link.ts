import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';

@Component({
  selector: 'app-watch-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, RouterLink],
  host: { '[class]': 'styles.root' },
  template: `
    @if (gameId(); as gameId) {
      <a
        appMenuSound
        [routerLink]="['/replays', gameId]"
        [attr.aria-label]="'Watch ' + what()"
        [class]="styles.watch"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.icon">
          <circle cx="12" cy="12" r="10.5" />
          <path d="M9.8 7.8v8.4l6.6-4.2z" [class]="styles.triangle" />
        </svg>
      </a>
    } @else {
      <span [class]="styles.hidden">no replay</span>
    }
  `,
})
export class WatchLink {
  readonly gameId = input.required<string | null>();
  readonly what = input.required<string>();

  protected readonly styles = {
    root: css({ display: 'block', minW: '24', justifySelf: 'end', flexShrink: '0' }),
    watch: css({
      display: 'grid',
      placeItems: 'center',
      pos: 'relative',
      rounded: 'full',
      color: '[var(--quiet)]',
      _before: {
        content: '""',
        pos: 'absolute',
        insetX: '-8',
        insetY: { base: '-8', _wide: '0' },
      },
      _hover: { color: 'inherit' },
    }),
    icon: css({
      w: '[var(--watch, 24px)]',
      h: '[var(--watch, 24px)]',
      maxH: { _wide: 'calc(var(--run) - 2 * {borderWidths.thick})' },
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 'thick',
      strokeLinejoin: 'round',
    }),
    triangle: css({ fill: 'currentColor' }),
    hidden: css({ srOnly: true }),
  };
}
