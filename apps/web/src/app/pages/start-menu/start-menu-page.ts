import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { css, cx } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';
import { isDesktopApp } from '../../core/desktop/desktop-app';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { Galaxy, PLANET_NAMES, type PlanetName } from '../../core/galaxy/galaxy';
import { PLANETS as SKY_PLANETS, linkPlaceOf } from '../../core/galaxy/sky-map';
import { BackKey, dialogOpen, isTextField } from '../../core/navigation/back-key';
import { Dialog } from '../../features/dialog/dialog';
import { FormButton } from '../../ui/form-button/form-button';
import { PlayerBadge } from './features/player-badge/player-badge';

interface PlanetInfo {
  label: string;
  path: string;
  text: string;
  inside: readonly string[];
}

const PLANETS: Readonly<Record<PlanetName, PlanetInfo>> = {
  multiplayer: {
    label: 'Multiplayer',
    path: '/multi',
    text: 'Ranked matches, and rooms to play with friends.',
    inside: ['Play ranked', 'Room listing'],
  },
  singleplayer: {
    label: 'Singleplayer',
    path: '/solo',
    text: 'Sprint, Highscore and Survival on your own.',
    inside: ['Sprint', 'Highscore', 'Survival'],
  },
  config: {
    label: 'Configuration',
    path: '/settings',
    text: 'Controls, handling, sound and your profile.',
    inside: ['Controls', 'Handling', 'Audio', 'Bubbles', 'Profile'],
  },
};

const NEXT_PLANET: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

function greeting(hour: number): string {
  if (hour < 5 || hour >= 18) return 'Good evening';
  return hour < 12 ? 'Good morning' : 'Good afternoon';
}

const spot = css.raw({
  pos: 'absolute',
  start: '0',
  insetBlockStart: '0',
  translate: { base: 'var(--narrow)', _wide: 'var(--wide)' },
  w: { base: 'var(--narrow-size)', _wide: 'var(--wide-size)' },
  h: { base: 'var(--narrow-size)', _wide: 'var(--wide-size)' },
  rounded: 'full',
  animationStyle: 'pop',
  _focusVisible: { ring: 'none' },
});
const label = css.raw({
  pos: 'absolute',
  start: '0',
  insetBlockStart: 'token(sizes.full)',
  stagePt: 28,
  whiteSpace: 'nowrap',
  textStyle: 'galaxy.planet',
  transformOrigin: 'top left',
  transitionProperty: 'transform',
  transitionDuration: 'pick',
  transitionTimingFunction: 'spring',
});
const pill = css.raw({
  py: '4',
  px: '16',
  rounded: 'full',
  bg: 'fg.default',
  color: 'bg.canvas',
});
const card = css.raw({
  display: 'flex',
  flexDir: 'column',
  alignItems: 'flex-start',
  gap: '16',
  py: '32',
  stagePs: { base: 20, _wide: 27 },
  pe: '20',
  rounded: 'card',
  rotate: { _wide: '3deg' },
  pos: { _wide: 'absolute' },
  stageX: { _wide: 1010 },
  stageY: { _wide: 170 },
  stageW: { _wide: 380 },
  animationStyle: 'glideIn',
  after: 400,
  transitionProperty: 'box-shadow',
  transitionDuration: 'normal',
});

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormButton, MenuSound, PlayerBadge, RouterLink],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.leaving',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage">
      <app-player-badge [class]="styles.badge" />
      <header [class]="styles.greeting">
        <p [class]="styles.hello">{{ hello() }}</p>
        <h1 [class]="styles.title">where to?</h1>
      </header>
      <nav aria-label="Main menu" [class]="styles.planets">
        @for (name of names; track name) {
          <a
            #planet
            appMenuSound
            [routerLink]="planets[name].path"
            [class]="styles.spots[name]"
            [style]="places[name]"
            (mouseenter)="galaxy.picked.set(name)"
            (focus)="galaxy.picked.set(name)"
          >
            <span [class]="galaxy.picked() === name ? styles.pickedLabel : styles.label">
              {{ planets[name].label }}
            </span>
          </a>
        }
      </nav>
      @let picked = galaxy.picked();
      <section data-paper aria-live="polite" [class]="styles.cards[picked]">
        <span [class]="styles.number">Planet 0{{ names.indexOf(picked) + 1 }}</span>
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
          [class]="styles.launch[picked]"
        >
          launch
        </a>
      </section>
      <div [class]="styles.keys">
        <span [class]="styles.key">
          <svg viewBox="0 0 32 14" role="img" aria-label="Arrow keys" [class]="styles.arrows">
            <path d="M10.5 2.5v9L3 7zM21.5 2.5v9L29 7z" />
          </svg>
          planet
        </span>
        <span [class]="styles.key">enter launch</span>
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
      </div>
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
  private readonly router = inject(Router);
  private readonly backKey = inject(BackKey);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('planet');

  protected readonly names = PLANET_NAMES;
  protected readonly planets = PLANETS;
  protected readonly places = {
    multiplayer: linkPlaceOf(SKY_PLANETS.multiplayer.start),
    singleplayer: linkPlaceOf(SKY_PLANETS.singleplayer.start),
    config: linkPlaceOf(SKY_PLANETS.config.start),
  };
  protected readonly desktopApp = isDesktopApp();
  protected readonly exiting = signal(false);
  protected readonly hello = computed(
    () => `${greeting(new Date().getHours())}, ${this.auth.user()?.username ?? 'player'}`,
  );

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    leaving: cx(GALAXY_PAGE_STYLES.leaving, css({ animation: 'fadeOut' })),
    badge: css({
      zIndex: 'raised',
      pos: { _wide: 'absolute' },
      insetBlockStart: { _wide: '24' },
      end: { _wide: '32' },
      animationStyle: 'glideIn',
      after: 460,
    }),
    greeting: css({
      pos: 'absolute',
      stageX: { base: 20, _wide: 60 },
      insetBlockStart: 'greetingTop',
      transform: 'rotate(-6deg)',
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 320,
    }),
    hello: css({ textStyle: 'galaxy.overline', layerStyle: 'muted' }),
    title: css({ textStyle: 'galaxy.title' }),
    planets: css({ stageH: { base: 430, _wide: 0 } }),
    spots: {
      multiplayer: css(spot, { after: 480 }),
      singleplayer: css(spot, { after: 600 }),
      config: css(spot, { after: 540 }),
    },
    label: css(label, { transform: 'scale(0.74)' }),
    pickedLabel: css(label, { transform: 'translateY(12%)' }),
    cards: {
      multiplayer: css(card, { shadow: 'cardMultiplayer' }),
      singleplayer: css(card, { shadow: 'cardSingleplayer' }),
      config: css(card, { shadow: 'cardConfig' }),
    },
    number: css(pill, { textStyle: 'galaxy.overline' }),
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
    launch: {
      multiplayer: css({ px: '32' }),
      singleplayer: css({ px: '32', bg: 'mode.singleplayer', color: 'sky.ink' }),
      config: css({ px: '32', bg: 'mode.config', color: 'sky.ink' }),
    },
    keys: css({
      display: { base: 'none', _wide: 'flex' },
      alignItems: 'center',
      gap: '8',
      pos: 'absolute',
      end: '32',
      insetBlockEnd: '32',
      animationStyle: 'rise',
      after: 600,
    }),
    arrows: css({
      h: '[0.8em]',
      fill: 'currentColor',
      stroke: 'currentColor',
      strokeWidth: 'thick',
      strokeLinejoin: 'round',
    }),
    key: css(pill, {
      display: { base: 'flex', _touch: 'none' },
      alignItems: 'center',
      gap: '8',
      textStyle: 'galaxy.label',
    }),
    actions: css({ display: 'flex', justifyContent: 'flex-end', gap: '16' }),
  };

  constructor() {
    this.galaxy.showWhileOpen('start');
    void this.friends.load();
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.desktopApp && this.backKey.handle(event, () => this.exiting.set(true))) return;
    if (dialogOpen() || isTextField(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const picked = this.names.indexOf(this.galaxy.picked());
    const step = NEXT_PLANET[event.key];
    if (step !== undefined) {
      const next = (picked + step + this.names.length) % this.names.length;
      this.links()[next]?.nativeElement.focus();
      event.preventDefault();
    } else if (event.key === 'Enter' && event.target === document.body && !event.repeat) {
      void this.router.navigateByUrl(this.planets[this.galaxy.picked()].path);
    }
  }

  protected exit(): void {
    window.close();
  }
}
