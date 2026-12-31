import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { css, cx } from 'styled-system/css';
import { link, spinner } from 'styled-system/recipes';
import { loaded } from '../../core/api/loaded';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { Galaxy } from '../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { NoticesStore } from '../../core/channel/notices.store';
import { flag, whilePending } from '../../core/pending/pending';
import { ProfileFlight } from '../../core/profiles/profile-flight';
import { ProfileLink } from '../../core/profiles/profile-link';
import { ProfileService } from '../../core/profiles/profile.service';
import { PlayerName } from '../player-name/player-name';
import { RankedQueue } from '../ranked-queue/ranked-queue';
import { AdminBadge } from '../../ui/admin-badge/admin-badge';
import { Elo } from '../../ui/elo/elo';
import { RankBadge } from '../../ui/rank-badge/rank-badge';
import { TryAgain } from '../../ui/try-again/try-again';

const root = css.raw({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: '12',
  pointerEvents: 'auto',
  alignSelf: 'flex-end',
  maxW: 'full',
  pos: { _wide: 'absolute' },
  insetBlockStart: { _wide: '24' },
  end: { _wide: 'contentEnd' },
  animationStyle: 'glideIn',
  after: 460,
});

const bell = css.raw({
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
  transitionProperty: 'opacity, visibility',
  transitionDuration: 'pick',
  _hover: { borderColor: 'fg.default' },
});

@Component({
  selector: 'app-player-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AdminBadge,
    Elo,
    MenuSound,
    PlayerName,
    ProfileLink,
    RankBadge,
    RankedQueue,
    RouterLink,
    TryAgain,
  ],
  template: `
    @if (shown()) {
      @if (auth.user(); as user) {
        <div data-galaxy [class]="styles.place" [animate.leave]="styles.leaving">
          <div [class]="styles.stage">
            <div [class]="besideBack() ? styles.rootBesideBack : styles.root">
              <app-ranked-queue besideName />
              @if (auth.hasAccount()) {
                <a
                  class="group"
                  routerLink="/notifications"
                  appMenuSound
                  [class]="showsBell() ? styles.bell : styles.bellHidden"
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
              <div
                [class]="styles.pill"
                [style.--picture]="pictureIsOnItsWay() ? 0 : null"
                [attr.aria-busy]="profile.isLoading() || null"
              >
                @if (auth.hasAccount()) {
                  <a
                    [appProfileLink]="user.username"
                    [picture]="name()?.shownPicture()"
                    isTheBadge
                    aria-label="Your profile"
                    [class]="styles.profile"
                  ></a>
                }
                @if (auth.isAdmin()) {
                  <app-admin-badge [class]="besideBack() ? styles.adminBesideBack : ''" />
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
                      <span [class]="spare()">Guest ·</span>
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
                    } @else if (profile.error()) {
                      <span [class]="spare()">Your rank didn't load ·</span>
                      <app-try-again [pending]="profile.isLoading()" (retry)="profile.reload()" />
                    } @else if (profile.isLoading()) {
                      <span [class]="spinnerStyles" aria-hidden="true"></span>
                      <span [class]="spare()">Loading your rank</span>
                    } @else if (standing(); as ranked) {
                      <app-rank-badge [rank]="ranked.rank" size="inline" />
                      <app-elo [of]="ranked" />
                    } @else {
                      Unranked
                    }
                  </span>
                </app-player-name>
              </div>
            </div>
          </div>
        </div>
      }
    }
  `,
})
export class PlayerBadge {
  protected readonly auth = inject(AuthStore);
  private readonly galaxy = inject(Galaxy);
  private readonly notices = inject(NoticesStore);
  private readonly profiles = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly flight = inject(ProfileFlight);

  protected readonly shown = this.galaxy.showsBadge;
  protected readonly besideBack = computed(() => this.galaxy.view() !== 'start');
  protected readonly showsBell = computed(() => this.galaxy.view() !== 'notifications');
  protected readonly leaving = signal(false);
  protected readonly name = viewChild(PlayerName);
  protected readonly pictureIsOnItsWay = computed(
    () => this.flight.homeward()?.toTheBadge ?? false,
  );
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
    place: cx(
      GALAXY_PAGE_STYLES.page,
      css({
        pos: 'absolute',
        insetX: '0',
        insetBlockStart: '0',
        zIndex: 'raised',
        pointerEvents: 'none',
      }),
    ),
    stage: GALAXY_PAGE_STYLES.stage,
    leaving: css({ animation: 'fadeOut' }),
    root: css(root),
    rootBesideBack: css(root, {
      maxW: { base: '[calc(100% - max(84px, var(--stage) * 84))]', _wide: 'full' },
    }),
    bell: css(bell),
    bellHidden: css(bell, { opacity: 'hidden', visibility: 'hidden' }),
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
      display: 'grid',
      placeItems: 'center',
      minW: 'icon',
      h: 'icon',
      lineHeight: 'none',
      px: '4',
      rounded: 'full',
      bg: 'accent.default',
      textAlign: 'center',
      textStyle: 'galaxy.label',
    }),
    spareBesideBack: css({ srOnly: { base: true, _wide: false } }),
    pill: css({
      minW: '0',
      pos: 'relative',
      display: 'flex',
      alignItems: 'center',
      gap: '12',
      h: 'pill',
      ps: { base: '12', _wide: '20' },
      pe: '8',
      rounded: 'full',
      bg: 'bg.surface',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      _hover: { '&:has(> a)': { borderColor: 'fg.default' } },
    }),
    profile: css({ pos: 'absolute', inset: '0', rounded: 'full' }),
    adminBesideBack: css({ display: { base: 'none', _wide: 'block' } }),
    name: css({ minW: '0', textStyle: 'galaxy.label', textAlign: 'end', pointerEvents: 'none' }),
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

  protected readonly spare = computed(() => (this.besideBack() ? this.styles.spareBesideBack : ''));

  constructor() {
    effect(() => {
      if (this.shown() && untracked(this.profile.error)) this.profile.reload();
    });
  }

  protected async makeAccount(): Promise<void> {
    await whilePending(flag(this.leaving), () => this.auth.logout());
    await this.router.navigateByUrl('/welcome?start=register');
  }
}
