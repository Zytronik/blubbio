import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { DESKTOP_SYSTEM } from '../../core/desktop/desktop-app';
import { Galaxy, type GalaxyView, type SatellitePlace } from '../../core/galaxy/galaxy';
import {
  MOONS_CLOSE_UP,
  SATELLITE_DURING,
  SATELLITE_INDEX,
  fromTheRow,
} from '../../core/galaxy/passing-spots';
import type { ViewWithTheRow } from '../../core/navigation/way-back';
import { MenuMoon, type MenuMoonName } from '../menu-moon/menu-moon';

interface Moon {
  label: string;
  path: string;
  name: MenuMoonName;
  count?: number;
}

const place = css.raw({
  display: 'flex',
  justifyContent: 'center',
  pos: { _wide: 'absolute' },
  insetX: '0',
  insetBlockEnd: { _wide: '32' },
  pointerEvents: 'none',
});
const row = css.raw({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'flex-end',
  justifyContent: 'center',
  rowGap: '16',
  columnGap: { base: '8', _wide: '16' },
  py: { base: '24', _wide: '0' },
  transitionProperty: 'opacity, display',
  transitionDuration: 'pick',
  transitionBehavior: 'allow-discrete',
});
const moon = css.raw({
  display: 'flex',
  flexDir: 'column',
  alignItems: 'center',
  gap: '8',
  transitionProperty: 'transform, opacity',
  transitionDuration: '{durations.flight}, {durations.pick}',
  transitionTimingFunction: 'flight',
});
const flight = css.raw({
  layerStyle: 'growsSmoothly',
  transitionProperty: 'transform, opacity',
  transitionDuration: 'flight',
  transitionTimingFunction: 'flight',
});
const outOfTheRow = css.raw(flight, {
  transform: 'translate(var(--across), calc(var(--up) * -1)) scale(var(--grown))',
});
const label = css.raw({
  transitionProperty: 'opacity',
  transitionDuration: 'pick',
});
const AT_HOME = {
  moon: css(moon, {
    transitionProperty: 'transform, opacity, pointer-events',
    transitionDuration: '{durations.flight}, {durations.pick}, 0s',
    transitionDelay: { _wide: '0s, {durations.pick}, {durations.flight}' },
    transitionBehavior: 'allow-discrete',
  }),
  drawing: css(flight),
  label: css(label, { transitionDelay: { _wide: 'pick' } }),
};

type Whereabouts = SatellitePlace | 'passed';
type Audience = 'everyone' | 'players';

const MOONS_FOR: Readonly<Partial<Record<GalaxyView, Audience>>> = {
  welcome: 'everyone',
  start: 'players',
} satisfies Record<ViewWithTheRow, Audience>;

@Component({
  selector: 'app-galaxy-links',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuMoon, MenuSound, RouterLink],
  template: `
    @if (shownFor()) {
      <div
        data-galaxy
        [class]="galaxy.satellite() === 'pastTheWindow' ? styles.pinnedPlace : styles.place"
        [animate.leave]="styles.leaving"
      >
        <div [class]="styles.stage">
          <nav
            aria-label="More"
            [class]="behindAPage() ? styles.rowBehind : styles.row"
            [style]="moonsFly()"
            [inert]="behindAPage()"
          >
            @for (moon of moons(); track moon.path; let index = $index) {
              @let look = styles[whereIs(moon)];
              <a
                class="group"
                appMenuSound
                [routerLink]="moon.path"
                [class]="styles.link"
                [style.--after]="arrival(index)"
                [style.--seat]="index - satelliteIndex"
                [animate.leave]="styles.leaving"
              >
                <span [class]="look.moon">
                  <span [class]="look.drawing">
                    <span [class]="styles.ball">
                      <app-menu-moon [name]="moon.name">
                        @if (moon.count) {
                          <span [class]="styles.count">{{ moon.count }}</span>
                        }
                      </app-menu-moon>
                    </span>
                  </span>
                  <span [class]="look.label">{{ moon.label }}</span>
                </span>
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
  protected readonly galaxy = inject(Galaxy);
  private readonly auth = inject(AuthStore);
  private readonly friends = inject(FriendsStore);
  private readonly offersDesktopApp = inject(DESKTOP_SYSTEM) !== null;

  protected readonly satelliteIndex = SATELLITE_INDEX;
  protected readonly behindAPage = computed(() => this.galaxy.satellite() !== 'home');
  protected readonly moonsFly = computed(() => ({
    ...fromTheRow(SATELLITE_DURING[this.galaxy.passing() ?? 'download']),
    '--close-up': `${MOONS_CLOSE_UP}`,
  }));
  private readonly forEveryone = computed<readonly Moon[]>(() => [
    { label: 'Wiki', path: '/wiki', name: 'wiki' },
    ...(this.offersDesktopApp || this.behindAPage()
      ? [{ label: 'Desktop app', path: '/download', name: 'desktopApp' } as const]
      : []),
    { label: 'Patch notes', path: '/patch-notes', name: 'patchNotes' },
  ]);
  private readonly forPlayers = computed<readonly Moon[]>(() => [
    { label: 'Roadmap', path: '/roadmap', name: 'roadmap' },
    {
      label: 'Channel',
      path: '/channel',
      name: 'channel',
      count: this.friends.incomingCount(),
    },
    ...(this.auth.isAdmin() ? [{ label: 'Admin', path: '/admin', name: 'admin' } as const] : []),
  ]);
  protected readonly shownFor = computed(() => {
    if (this.behindAPage()) return MOONS_FOR[this.galaxy.sky()] ?? 'players';
    const view = this.galaxy.view();
    return view === null ? undefined : MOONS_FOR[view];
  });
  protected readonly moons = computed(() =>
    this.shownFor() === 'players'
      ? [...this.forEveryone(), ...this.forPlayers()]
      : this.forEveryone(),
  );

  protected whereIs({ name }: Moon): Whereabouts {
    return this.behindAPage() && name !== 'desktopApp' ? 'passed' : this.galaxy.satellite();
  }

  protected arrival(index: number): string {
    const first = this.galaxy.view() === 'welcome' ? 400 : 480;
    return `${first + index * 40}ms`;
  }

  protected readonly styles = {
    place: css(place),
    pinnedPlace: css(place, { pos: { _wide: 'fixed' } }),
    leaving: css({ animation: 'fadeOut' }),
    stage: css({
      display: 'flex',
      justifyContent: { base: 'center', _wide: 'flex-start' },
      w: 'full',
      stageW: { _wide: 1440 },
      stagePs: { _wide: 60 },
    }),
    row: css(row, { pointerEvents: 'auto' }),
    rowBehind: css(row, {
      display: { base: 'none', _wide: 'flex' },
      opacity: { base: 'hidden', _wide: 'unset' },
    }),
    link: css({
      stageW: 100,
      whiteSpace: 'nowrap',
      textStyle: 'galaxy.label',
      animationStyle: 'pop',
    }),
    home: AT_HOME,
    passed: {
      ...AT_HOME,
      moon: css(moon, {
        opacity: 'hidden',
        pointerEvents: 'none',
        transform:
          'translate(calc(var(--stage) * 500 * var(--seat)), calc(var(--stage) * -300)) scale(var(--close-up))',
      }),
    },
    besideWindow: {
      ...AT_HOME,
      drawing: css(outOfTheRow),
      label: css(label, { opacity: 'hidden' }),
    },
    pastTheWindow: {
      ...AT_HOME,
      drawing: css(outOfTheRow, { opacity: 'hidden' }),
      label: css(label, { opacity: 'hidden' }),
    },
    ball: css({
      layerStyle: 'growsSmoothly',
      display: 'block',
      pos: 'relative',
      stageW: 48,
      stageH: 48,
      transitionProperty: 'scale, translate',
      transitionDuration: 'pick',
      transitionTimingFunction: 'spring',
      _groupHover: { scale: '1.3', translate: '0 -8px' },
      _groupFocusVisible: { scale: '1.3', translate: '0 -8px' },
      _groupActive: { scale: '1.1' },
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
