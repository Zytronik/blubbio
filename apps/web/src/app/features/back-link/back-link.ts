import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-back-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, RouterLink],
  template: `
    <a
      appButton
      tone="secondary"
      size="sm"
      sound="back"
      [attr.aria-label]="label()"
      [routerLink]="target()"
    >
      <span [class]="escape">esc</span> <span [class]="text">{{ label() }}</span>
    </a>
  `,
})
export class BackLink {
  readonly path = input.required<string>();
  readonly label = input('Back');

  private readonly router = inject(Router);
  protected readonly target = computed(() => this.router.parseUrl(this.path()));

  protected readonly text = css({ textTransform: 'lowercase' });
  protected readonly escape = css({
    display: { base: 'none', _wide: { base: 'inline', _touch: 'none' } },
  });
}
