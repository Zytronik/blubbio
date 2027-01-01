import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { css } from 'styled-system/css';
import { BackKey } from '../../core/navigation/back-key';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { BackLink } from '../back-link/back-link';

@Component({
  selector: 'app-pinned-back',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, KeyHints],
  host: { '[class]': 'styles.root', '(document:keydown)': 'onKey($event)' },
  template: `
    <div [class]="styles.stage">
      <app-key-hints [enter]="null">
        <app-back-link [path]="path()" [class]="styles.link" />
      </app-key-hints>
    </div>
  `,
})
export class PinnedBack {
  readonly path = input.required<string>();

  private readonly backKey = inject(BackKey);

  protected readonly styles = {
    root: css({
      display: { _wide: 'flex' },
      justifyContent: 'center',
      pos: { _wide: 'fixed' },
      insetX: '0',
      insetBlockEnd: '0',
      zIndex: 'raised',
      pointerEvents: 'none',
      stageH: { _wide: 64 },
      bgImage: { _wide: 'linear-gradient(transparent, {colors.bg.canvas} 70%)' },
    }),
    stage: css({ pos: { _wide: 'relative' }, w: { _wide: 'stageWidth' } }),
    link: css({ display: 'flex', rounded: 'full', bg: 'bg.canvas', pointerEvents: 'auto' }),
  };

  protected onKey(event: KeyboardEvent): void {
    this.backKey.handle(event, this.path());
  }
}
