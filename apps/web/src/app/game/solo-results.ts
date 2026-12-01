import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { css } from 'styled-system/css';
import { FormButton } from '../forms/form-button';
import { PagePlaceholder } from '../layout/page-placeholder';
import type { PageMode } from '../layout/screen';

/** After a solo game, on the page of its mode. Empty for now. */
@Component({
  selector: 'app-solo-results',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder, FormButton],
  template: `
    <app-page-placeholder title="Results" [mode]="mode()">
      <div [class]="actions">
        <button type="button" appButton (click)="again.emit()">Again</button>
        <button type="button" appButton tone="secondary" (click)="closed.emit()">Done</button>
      </div>
    </app-page-placeholder>
  `,
})
export class SoloResults {
  readonly mode = input.required<PageMode>();
  readonly again = output();
  readonly closed = output();

  protected readonly actions = css({ display: 'flex', gap: 'stack' });
}
