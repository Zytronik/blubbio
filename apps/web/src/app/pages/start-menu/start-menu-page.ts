import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { isDesktopApp } from '../../core/desktop/desktop-app';
import { GALAXY_PAGE_STYLES, PICKED_CARD, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { Galaxy, PLANET_NAMES, type PlanetName } from '../../core/galaxy/galaxy';
import {
  type LinkPlace,
  PLANETS as SKY_PLANETS,
  SINGLEPLAYER,
  linkPlaceOf,
} from '../../core/galaxy/sky-map';
import { BackKey } from '../../core/navigation/back-key';
import { Dialog } from '../../features/dialog/dialog';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { FormButton } from '../../ui/form-button/form-button';
import { PlanetNav } from '../../ui/planet-nav/planet-nav';

interface PlanetInfo {
  label: string;
  path: string;
  place: LinkPlace;
  text: string;
  inside: readonly string[];
}

const PLANETS: Readonly<Record<PlanetName, PlanetInfo>> = {
  multiplayer: {
    label: 'Multiplayer',
    path: '/multi',
    place: linkPlaceOf(SKY_PLANETS.multiplayer.start),
    text: 'Ranked matches, and rooms to play with friends.',
    inside: ['Play ranked', 'Room listing'],
  },
  singleplayer: {
    label: 'Singleplayer',
    path: '/solo',
    place: linkPlaceOf(SINGLEPLAYER),
    text: 'Sprint, Highscore and Survival on your own.',
    inside: ['Sprint', 'Highscore', 'Survival'],
  },
  config: {
    label: 'Configuration',
    path: '/settings',
    place: linkPlaceOf(SKY_PLANETS.config.start),
    text: 'Controls, handling, sound and your profile.',
    inside: ['Controls', 'Handling', 'Audio', 'Bubbles', 'Profile'],
  },
};

const launch = css.raw({ px: '32', bg: '[var(--planet)]' });

function greeting(hour: number): string {
  if (hour < 5 || hour >= 18) return 'Good evening';
  return hour < 12 ? 'Good morning' : 'Good afternoon';
}

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormButton, KeyHints, PlanetNav, RouterLink],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.flyingPast',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + colors[galaxy.picked()]">
      <header [class]="styles.greeting">
        <p [class]="styles.hello">{{ hello() }}</p>
        <h1 [class]="styles.title">where to?</h1>
      </header>
      <app-planet-nav
        label="Main menu"
        [planets]="links"
        [(picked)]="galaxy.picked"
        [class]="styles.planets"
      />
      @let picked = galaxy.picked();
      <section data-paper aria-live="polite" [class]="styles.card">
        <h2 [class]="styles.cardTitle">{{ planets[picked].label }}</h2>
        <p [class]="styles.text">{{ planets[picked].text }}</p>
        <ul [class]="styles.inside">
          @for (part of planets[picked].inside; track part) {
            <li [class]="styles.part">{{ part }}</li>
          }
        </ul>
        <a
          appButton
          [routerLink]="planets[picked].path"
          [attr.aria-label]="'Launch ' + planets[picked].label"
          [class]="picked === 'multiplayer' ? styles.launch : styles.brightLaunch"
        >
          launch
        </a>
      </section>
      <app-key-hints picks="planet" enter="launch">
        @if (desktopApp) {
          <button
            type="button"
            appButton
            tone="secondary"
            size="sm"
            sound="back"
            aria-label="Exit"
            (click)="exiting.set(true)"
          >
            esc exit
          </button>
        }
      </app-key-hints>
    </main>
    <app-dialog [open]="exiting()" title="Exit blubb.io?" (closed)="exiting.set(false)">
      <p [class]="styles.text">This closes the app.</p>
      <div [class]="styles.actions">
        <button type="button" appButton tone="secondary" (click)="exiting.set(false)">Stay</button>
        <button type="button" appButton (click)="exit()">Exit</button>
      </div>
    </app-dialog>
  `,
})
export class StartMenuPage {
  protected readonly galaxy = inject(Galaxy);
  private readonly auth = inject(AuthStore);
  private readonly friends = inject(FriendsStore);
  private readonly backKey = inject(BackKey);
  private readonly nav = viewChild.required(PlanetNav);

  protected readonly planets = PLANETS;
  protected readonly colors = PLANET_COLORS;
  protected readonly links = PLANET_NAMES.map((name) => ({ name, ...PLANETS[name] }));
  protected readonly desktopApp = isDesktopApp();
  protected readonly exiting = signal(false);
  protected readonly hello = computed(
    () => `${greeting(new Date().getHours())}, ${this.auth.user()?.username ?? 'player'}`,
  );

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    greeting: css({
      pos: 'absolute',
      stageX: { base: 20, _wide: 60 },
      insetBlockStart: 'greetingTop',
      transform: { base: 'rotate(-3deg)', _wide: 'rotate(-6deg)' },
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 320,
    }),
    hello: css({ textStyle: 'galaxy.overline', layerStyle: 'muted' }),
    title: css({ textStyle: 'galaxy.title' }),
    planets: css({ display: 'block', stageH: { base: 526, _wide: 0 } }),
    card: css(PICKED_CARD),
    cardTitle: css({ textStyle: 'galaxy.card' }),
    text: css({ textStyle: 'galaxy.lead' }),
    inside: css({ display: 'flex', flexWrap: 'wrap', gap: '8' }),
    part: css({
      px: '12',
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'fg.default',
      textStyle: 'galaxy.label',
    }),
    launch: css(launch),
    brightLaunch: css(launch, { color: 'sky.ink' }),
    actions: css({ display: 'flex', justifyContent: 'flex-end', gap: '16' }),
  };

  constructor() {
    this.galaxy.showWhileOpen('start');
    void this.friends.load();
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.desktopApp && this.backKey.handle(event, () => this.exiting.set(true))) return;
    this.nav().onKey(event);
  }

  protected exit(): void {
    window.close();
  }
}
