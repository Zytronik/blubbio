import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type ActivatedRouteSnapshot, NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { css } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { isRegistered, type Role } from '@blubbio/shared';
import { ProfileService } from '../../core/profiles/profile.service';
import { Avatar } from '../avatar/avatar';
import { PlayerName } from '../player-name/player-name';

function hidesBadge(route: ActivatedRouteSnapshot | null): boolean {
  return route !== null && (route.data['hideBadge'] === true || hidesBadge(route.firstChild));
}

const ROLE_LABELS: Record<Role, string> = { guest: 'Guest', user: 'Registered', admin: 'Admin' };

@Component({
  selector: 'app-user-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerName, Avatar],
  template: `
    @let user = auth.user();
    @if (user && !hidden()) {
      <div [class]="styles.root">
        <div [class]="styles.who">
          <app-player-name [username]="user.username" align="end" [class]="styles.name" />
          <span [class]="styles.role">{{ roleLabel() }}</span>
        </div>
        <app-avatar [url]="avatarUrl()" />
      </div>
    }
  `,
})
export class UserBadge {
  protected readonly auth = inject(AuthStore);
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);

  protected readonly hidden = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => hidesBadge(this.router.routerState.snapshot.root)),
    ),
    { initialValue: false },
  );

  // Guests have no picture of their own.
  private readonly profile = resource({
    params: () => {
      const user = this.auth.user();
      return user && isRegistered(user)
        ? { username: user.username, version: this.profiles.version() }
        : undefined;
    },
    loader: ({ params }) => this.profiles.get(params.username),
  });

  // The badge does without the picture when the profile can't load.
  protected readonly avatarUrl = computed(() =>
    this.profile.hasValue() ? (this.profile.value()?.avatarUrl ?? null) : null,
  );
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
