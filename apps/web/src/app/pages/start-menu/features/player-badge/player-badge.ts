import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { css, cx } from 'styled-system/css';
import { link, spinner } from 'styled-system/recipes';
import { loaded } from '../../../../core/api/loaded';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { AuthStore } from '../../../../core/auth/auth.store';
import { NoticesStore } from '../../../../core/channel/notices.store';
import { flag, whilePending } from '../../../../core/pending/pending';
import { ProfileService } from '../../../../core/profiles/profile.service';
import { PlayerName } from '../../../../features/player-name/player-name';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';

@Component({
  selector: 'app-player-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, PlayerName, RankBadge, RouterLink],
  host: { '[class]': 'styles.root' },
  template: `
    @if (auth.user(); as user) {
      @if (auth.hasAccount()) {
        <a
          class="group"
          routerLink="/notifications"
          appMenuSound
          [class]="styles.bell"
          [attr.aria-label]="noticesLabel()"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.bellIcon">
            <path
              d="M12 2a7 7 0 0 0-7 7c0 4.6-1.6 6-2.5 7.4A1 1 0 0 0 3.3 18h17.4a1 1 0 0 0 .8-1.6C20.6 15 19 13.6 19 9a7 7 0 0 0-7-7zM8.5 20a3.5 3 0 0 0 7 0z"
            />
          </svg>
          @if (noticesMark(); as mark) {
            <span aria-hidden="true" [class]="styles.count">{{ mark }}</span>
          }
        </a>
      }
      <div [class]="styles.pill" [attr.aria-busy]="profile.isLoading() || null">
        @if (auth.hasAccount()) {
          <a
            [routerLink]="['/u', user.username]"
            appMenuSound
            aria-label="Your profile"
            [class]="styles.profile"
          ></a>
        }
        @if (auth.isAdmin()) {
          <span [class]="styles.admin">Admin</span>
        }
        <app-player-name
          [username]="user.username"
          [avatarUrl]="avatarUrl()"
          picture="end"
          pictureSize="badge"
          [plain]="true"
          [class]="styles.name"
        >
          <span [class]="styles.line">
            @if (auth.isGuest()) {
              Guest ·
              <button
                type="button"
                appMenuSound
                [disabled]="leaving()"
                [attr.aria-busy]="leaving() || null"
                [class]="styles.action"
                (click)="makeAccount()"
              >
                make an account
              </button>
            } @else if (profile.isLoading()) {
              <span [class]="spinnerStyles" aria-hidden="true"></span> Loading your rank
            } @else if (profile.error()) {
              Your rank didn't load ·
              <button type="button" appMenuSound [class]="styles.action" (click)="profile.reload()">
                try again
              </button>
            } @else if (standing(); as ranked) {
              <app-rank-badge [rank]="ranked.rank" size="md" /> · {{ ranked.rating }}
            } @else {
              Unranked
            }
          </span>
        </app-player-name>
      </div>
    }
  `,
})
export class PlayerBadge {
  protected readonly auth = inject(AuthStore);
  private readonly notices = inject(NoticesStore);
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);

  protected readonly leaving = signal(false);
  protected readonly profile = resource({
    params: () => {
      const user = this.auth.user();
      return user && this.auth.hasAccount()
        ? { username: user.username, version: this.profiles.version() }
        : undefined;
    },
    loader: ({ params }) => this.profiles.get(params.username),
  });
  private readonly mine = computed(() => loaded(this.profile));
  protected readonly avatarUrl = computed(() => this.mine()?.avatarUrl ?? null);
  protected readonly standing = computed(() => {
    const ranked = this.mine()?.ranked ?? null;
    return ranked === null || ranked.unranked ? null : ranked;
  });
  protected readonly noticesMark = computed(() => {
    if (this.notices.failed()) return '!';
    return this.notices.unread() > 0 ? String(this.notices.unread()) : null;
  });
  protected readonly noticesLabel = computed(() => {
    if (this.notices.failed()) return "Notifications (couldn't load)";
    const unread = this.notices.unread();
    return unread > 0 ? `Notifications (${unread})` : 'Notifications';
  });

  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12' }),
    bell: css({
      pos: 'relative',
      display: 'grid',
      placeItems: 'center',
      flexShrink: '0',
      w: 'pill',
      h: 'pill',
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      _hover: { borderColor: 'fg.default' },
    }),
    bellIcon: css({
      w: '1/2',
      h: '1/2',
      fill: 'currentColor',
      transformOrigin: 'top',
      _groupHover: { animation: 'ring' },
      _groupFocusVisible: { animation: 'ring' },
    }),
    count: css({
      pos: 'absolute',
      insetBlockStart: '0',
      end: '0',
      translate: '25% -25%',
      minW: 'icon',
      px: '4',
      rounded: 'full',
      bg: 'accent.default',
      textAlign: 'center',
      textStyle: 'galaxy.label',
    }),
    pill: css({
      pos: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: '12',
      py: '4',
      ps: '20',
      pe: '8',
      rounded: 'full',
      bg: 'bg.surface',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      _hover: { '&:has(> a)': { borderColor: 'fg.default' } },
    }),
    profile: css({ pos: 'absolute', inset: '0', rounded: 'full' }),
    admin: css({
      px: '12',
      rounded: 'full',
      bg: 'moon.admin',
      color: 'sky.ink',
      textStyle: 'galaxy.overline',
    }),
    name: css({ textStyle: 'galaxy.label', textAlign: 'end', pointerEvents: 'none' }),
    line: css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: '4',
      whiteSpace: 'nowrap',
      layerStyle: 'muted',
    }),
    action: cx(
      link({ tone: 'name', tapArea: true }),
      css({
        textDecoration: 'underline',
        pointerEvents: 'auto',
      }),
    ),
  };

  protected async makeAccount(): Promise<void> {
    await whilePending(flag(this.leaving), () => this.auth.logout());
    await this.router.navigateByUrl('/welcome?start=register');
  }
}
