import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';

@Component({
  selector: 'app-key-hints',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    @if (picks(); as picked) {
      <span [class]="styles.key">
        <svg viewBox="0 0 32 14" role="img" aria-label="Arrow keys" [class]="styles.arrows">
          <path d="M10.5 2.5v9L3 7zM21.5 2.5v9L29 7z" />
        </svg>
        {{ picked }}
      </span>
    }
    @if (enter(); as does) {
      <span [class]="styles.key">enter {{ does }}</span>
    }
    <ng-content />
  `,
})
export class KeyHints {
  readonly picks = input<string>();
  readonly enter = input.required<string | null>();

  protected readonly styles = {
    root: css({
      display: 'flex',
      alignItems: 'center',
      gap: '8',
      pos: 'absolute',
      start: { base: '20', _wide: 'auto' },
      end: { _wide: 'contentEnd' },
      insetBlockStart: { base: '20', _wide: 'auto' },
      insetBlockEnd: { _wide: '32' },
      h: { base: 'pill', _wide: 'auto' },
      animationStyle: 'rise',
      after: 600,
    }),
    arrows: css({
      h: '[0.8em]',
      fill: 'currentColor',
      stroke: 'currentColor',
      strokeWidth: 'thick',
      strokeLinejoin: 'round',
    }),
    key: css({
      display: { base: 'none', _wide: { base: 'flex', _touch: 'none' } },
      alignItems: 'center',
      gap: '8',
      py: '4',
      px: '16',
      borderWidth: 'heavy',
      borderStyle: 'solid',
      borderColor: 'fg.default',
      rounded: 'full',
      bg: 'fg.default',
      color: 'bg.canvas',
      textStyle: 'galaxy.label',
    }),
  };
}
