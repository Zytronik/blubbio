import { ChangeDetectionStrategy, Component, computed, inject, resource } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter, map } from 'rxjs';
import { isRegistered } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { ROLE_LABELS } from '../../core/auth/role-labels';
import { ProfileService } from '../../core/profiles/profile.service';
import { loaded } from '../../core/api/loaded';
import { MenuSound } from '../../core/audio/menu-sound';
import { NoticesStore } from '../../core/channel/notices.store';
import { Galaxy } from '../../core/galaxy/galaxy';
import { ActiveGameService } from '../../core/game/active-game.service';
import { PlayerName } from '../player-name/player-name';

function hidesBadge(route: ActivatedRouteSnapshot | null): boolean {
  return route !== null && (route.data['hideBadge'] === true || hidesBadge(route.firstChild));
}

@Component({
  selector: 'app-user-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, PlayerName, RouterLink],
  template: `
    @let user = auth.user();
    @if (user && !hidden()) {
      <div [class]="styles.root">
        <app-player-name
          [username]="user.username"
          [avatarUrl]="avatarUrl()"
          picture="end"
          align="end"
          [class]="styles.name"
        />
        <span [class]="styles.row">
          @if (auth.hasAccount() && !activeGame.playing()) {
            <a
              routerLink="/notifications"
              appMenuSound
              [class]="notices.unread() > 0 ? styles.unread : styles.notices"
              >{{ noticesLabel() }}</a
            >
          }
          <span [class]="styles.role">{{ roleLabel() }}</span>
        </span>
      </div>
    }
  `,
})
export class UserBadge {
  protected readonly auth = inject(AuthStore);
  protected readonly activeGame = inject(ActiveGameService);
  protected readonly notices = inject(NoticesStore);
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly galaxy = inject(Galaxy);

  private readonly hiddenByRoute = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map(() => hidesBadge(this.router.routerState.snapshot.root)),
    ),
    { initialValue: false },
  );

  protected readonly hidden = computed(() => this.hiddenByRoute() || this.galaxy.view() !== null);

  private readonly profile = resource({
    params: () => {
      const user = this.auth.user();
      return user && isRegistered(user)
        ? { username: user.username, version: this.profiles.version() }
        : undefined;
    },
    loader: ({ params }) => this.profiles.get(params.username),
  });

  protected readonly avatarUrl = computed(() => loaded(this.profile)?.avatarUrl ?? null);
  protected readonly roleLabel = computed(() => ROLE_LABELS[this.auth.user()?.role ?? 'guest']);
  protected readonly noticesLabel = computed(() => {
    const unread = this.notices.unread();
    return unread > 0 ? `Notifications (${unread})` : 'Notifications';
  });
  protected readonly styles = {
    root: css({
      pos: 'fixed',
      insetBlockStart: '16',
      end: '16',
      zIndex: 'raised',
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-end',
      py: '8',
      px: '16',
      bg: 'bg.surface',
      rounded: 'md',
    }),
    name: css({ textStyle: 'body.label' }),
    row: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
    notices: css({ textStyle: 'body.small', _hover: { textDecoration: 'underline' } }),
    unread: css({
      textStyle: 'body.small',
      color: 'accent.default',
      _hover: { textDecoration: 'underline' },
    }),
    role: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
