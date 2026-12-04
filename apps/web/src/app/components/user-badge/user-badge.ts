import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { PlayerName } from '../player-name/player-name';
import type { Role } from '@blubbio/shared';

const ROLE_LABELS: Record<Role, string> = { guest: 'Guest', user: 'Registered', admin: 'Admin' };

@Component({
  selector: 'app-user-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerName],
  template: `
    @if (auth.user(); as user) {
      <div [class]="styles.root">
        <div [class]="styles.who">
          <app-player-name [username]="user.username" align="end" [class]="styles.name" />
          <span [class]="styles.role">{{ roleLabel() }}</span>
        </div>
      </div>
    }
  `,
})
export class UserBadge {
  protected readonly auth = inject(AuthStore);

  protected readonly roleLabel = computed(() => ROLE_LABELS[this.auth.user()?.role ?? 'guest']);
  protected readonly styles = {
    root: css({
      pos: 'fixed',
      insetBlockStart: '16',
      end: '16',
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
}
