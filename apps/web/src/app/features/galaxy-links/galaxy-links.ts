import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { DESKTOP_SYSTEM } from '../../core/desktop/desktop-app';
import { Galaxy, type GalaxyView } from '../../core/galaxy/galaxy';
import { Ball } from '../../ui/ball/ball';

interface Moon {
  label: string;
  path: string;
  ball: string;
  count?: number;
}

const ringOut = css.raw({ scale: '1.3' });
const ball = css.raw({
  pos: 'relative',
  stageW: 48,
  stageH: 48,
  transitionProperty: 'scale, translate',
  transitionDuration: 'pick',
  transitionTimingFunction: 'spring',
  _groupHover: { scale: '1.3', translate: '0 -8px', _before: ringOut },
  _groupFocusVisible: { scale: '1.3', translate: '0 -8px', _before: ringOut },
  _groupActive: { scale: '1.1' },
  _before: {
    content: '""',
    pos: 'absolute',
    inset: '0',
    rounded: 'full',
    borderWidth: 'thick',
    borderStyle: 'solid',
    borderColor: 'currentColor',
    scale: '0',
    transitionProperty: 'scale',
    transitionDuration: 'pick',
    transitionTimingFunction: 'spring',
  },
});

const MOONS_FOR: Readonly<Record<GalaxyView, 'everyone' | 'players' | 'nobody'>> = {
  welcome: 'everyone',
  start: 'players',
  solo: 'nobody',
  multi: 'nobody',
  rooms: 'nobody',
  room: 'nobody',
  ranked: 'nobody',
  profile: 'nobody',
  notifications: 'nobody',
  sprint: 'nobody',
  highscore: 'nobody',
  survival: 'nobody',
};

const MOON_BALLS = {
  wiki: css(ball, { color: 'moon.wiki' }),
  patchNotes: css(ball, { color: 'moon.patchNotes' }),
  desktopApp: css(ball, { color: 'moon.desktopApp' }),
  channel: css(ball, { color: 'moon.channel' }),
  roadmap: css(ball, { color: 'moon.roadmap' }),
  admin: css(ball, { color: 'moon.admin' }),
};

@Component({
  selector: 'app-galaxy-links',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball, MenuSound, RouterLink],
  template: `
    @if (shownFor() !== 'nobody') {
      <div data-galaxy [class]="styles.place" [animate.leave]="styles.leaving">
        <div [class]="styles.stage">
          <nav aria-label="More" [class]="styles.moons">
            @for (moon of moons(); track moon.path; let index = $index) {
              <a
                class="group"
                appMenuSound
                [routerLink]="moon.path"
                [class]="styles.moon"
                [style.--after]="arrival(index)"
                [animate.leave]="styles.leaving"
              >
                <span [class]="moon.ball">
                  <app-ball />
                  @if (moon.count) {
                    <span aria-hidden="true" [class]="styles.count">{{ moon.count }}</span>
                  }
                </span>
                {{ moon.label }}
                @if (moon.count) {
                  <span [class]="styles.srOnly">({{ moon.count }})</span>
                }
              </a>
            }
          </nav>
        </div>
      </div>
    }
  `,
})
export class GalaxyLinks {
  private readonly galaxy = inject(Galaxy);
  private readonly auth = inject(AuthStore);
  private readonly friends = inject(FriendsStore);
  private readonly offersDesktopApp = inject(DESKTOP_SYSTEM) !== null;

  private readonly forEveryone: readonly Moon[] = [
    { label: 'Wiki', path: '/wiki', ball: MOON_BALLS.wiki },
    ...(this.offersDesktopApp
      ? [{ label: 'Desktop app', path: '/download', ball: MOON_BALLS.desktopApp }]
      : []),
    { label: 'Patch notes', path: '/patch-notes', ball: MOON_BALLS.patchNotes },
  ];
  private readonly forPlayers = computed<readonly Moon[]>(() => [
    { label: 'Roadmap', path: '/roadmap', ball: MOON_BALLS.roadmap },
    {
      label: 'Channel',
      path: '/channel',
      ball: MOON_BALLS.channel,
      count: this.friends.incomingCount(),
    },
    ...(this.auth.isAdmin() ? [{ label: 'Admin', path: '/admin', ball: MOON_BALLS.admin }] : []),
  ]);
  protected readonly shownFor = computed(() => {
    const view = this.galaxy.view();
    return view === null ? 'nobody' : MOONS_FOR[view];
  });
  protected readonly moons = computed(() =>
    this.shownFor() === 'players' ? [...this.forEveryone, ...this.forPlayers()] : this.forEveryone,
  );

  protected arrival(index: number): string {
    const first = this.galaxy.view() === 'welcome' ? 400 : 480;
    return `${first + index * 40}ms`;
  }

  protected readonly styles = {
    place: css({
      display: 'flex',
      justifyContent: 'center',
      pos: { _wide: 'absolute' },
      insetX: '0',
      insetBlockEnd: { _wide: '32' },
      py: { base: '24', _wide: '0' },
      pointerEvents: 'none',
    }),
    leaving: css({ animation: 'fadeOut' }),
    stage: css({
      display: 'flex',
      justifyContent: { base: 'center', _wide: 'flex-start' },
      w: 'full',
      stageW: { _wide: 1440 },
      stagePs: { _wide: 60 },
    }),
    moons: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      justifyContent: 'center',
      rowGap: '16',
      columnGap: { base: '8', _wide: '16' },
      pointerEvents: 'auto',
    }),
    moon: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      gap: '8',
      stageW: 100,
      whiteSpace: 'nowrap',
      textStyle: 'galaxy.label',
      animationStyle: 'pop',
    }),
    count: css({
      pos: 'absolute',
      inset: '0',
      display: 'grid',
      placeItems: 'center',
      color: 'sky.ink',
      textStyle: 'galaxy.label',
    }),
    srOnly: css({ srOnly: true }),
  };
}
