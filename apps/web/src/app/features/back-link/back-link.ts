import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-back-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, RouterLink],
  template: `
    <a appButton tone="secondary" size="sm" sound="back" aria-label="Back" [routerLink]="path()">
      <span [class]="escape">esc</span> back
    </a>
  `,
})
export class BackLink {
  readonly path = input.required<string>();

  protected readonly escape = css({
    display: { base: 'none', _wide: { base: 'inline', _touch: 'none' } },
  });
}
