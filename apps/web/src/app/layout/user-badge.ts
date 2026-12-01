import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { css } from 'styled-system/css';
import { AuthStore } from '../auth/auth.store';
import { FormButton } from '../forms/form-button';

/** Who is playing, top right, with a way out. */
@Component({
  selector: 'app-user-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    @if (auth.user(); as user) {
      <div [class]="styles.root">
        <div [class]="styles.who">
          <span [class]="styles.name">{{ user.username }}</span>
          <span [class]="styles.role">{{ auth.isGuest() ? 'Guest' : 'Registered' }}</span>
        </div>
        <button type="button" appButton tone="ghost" size="sm" (click)="logout()">
          {{ auth.isGuest() ? 'Leave' : 'Log out' }}
        </button>
      </div>
    }
  `,
})
export class UserBadge {
  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  protected readonly styles = {
    root: css({
      pos: 'fixed',
      insetBlockStart: '16',
      insetInlineEnd: '16',
      zIndex: 'raised',
      display: 'flex',
      alignItems: 'center',
      gap: 'stack',
      py: '8',
      px: '16',
      bg: 'bg.surface',
      rounded: 'md',
    }),
    who: css({ display: 'flex', flexDir: 'column' }),
    name: css({ textStyle: 'body.label' }),
    role: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  protected async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigateByUrl('/welcome');
  }
}
