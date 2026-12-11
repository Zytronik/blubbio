import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { EditKind, GameEdit, IncomingGarbage } from '@blubbio/game';
import { css } from 'styled-system/css';
import { formatGameTime } from '../../../../core/game/format-time';
import { FormButton } from '../../../../ui/form-button/form-button';

@Component({
  selector: 'app-garbage-controls',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <p [class]="styles.muted">{{ text() }}</p>
    <div [class]="styles.actions">
      @for (rows of [1, 5]; track rows) {
        <button
          type="button"
          appButton
          size="sm"
          tone="secondary"
          [disabled]="disabled()"
          [pending]="pending() === 'garbage'"
          (click)="edit.emit({ kind: 'garbage', rows })"
        >
          +{{ rows }} {{ rows === 1 ? 'row' : 'rows' }}
        </button>
      }
      <button
        type="button"
        appButton
        size="sm"
        tone="secondary"
        [disabled]="disabled() || incoming().length === 0"
        [pending]="pending() === 'clearGarbage'"
        (click)="edit.emit({ kind: 'clearGarbage' })"
      >
        Clear
      </button>
    </div>
  `,
})
export class GarbageControls {
  readonly incoming = input.required<readonly IncomingGarbage[]>();
  readonly disabled = input(false);
  readonly pending = input<EditKind | null>(null);
  readonly edit = output<GameEdit>();

  protected readonly text = computed(() => {
    const incoming = this.incoming();
    const next = incoming[0];
    return next
      ? `${incoming.length} garbage rows coming, the next at ${formatGameTime(next.landsAt)}`
      : 'No garbage coming';
  });
  protected readonly styles = {
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
  };
}
