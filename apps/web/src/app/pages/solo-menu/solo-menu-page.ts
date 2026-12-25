import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { Galaxy } from '../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES, PICKED_CARD, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { MODES, linkPlaceOf } from '../../core/galaxy/sky-map';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { BackKey } from '../../core/navigation/back-key';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { FormButton } from '../../ui/form-button/form-button';
import { PlanetNav } from '../../ui/planet-nav/planet-nav';
import { ModeRecords } from './features/mode-records/mode-records';

const TAGS: Readonly<Record<SoloMode, string>> = {
  sprint: '{sprint.clearTarget} bubbles',
  highscore: '{highscore.timeLimit} on the clock',
  survival: 'No refills',
};

const START_MENU = '/';

@Component({
  selector: 'app-solo-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, KeyHints, MenuSound, ModeRecords, PlanetNav, RouterLink],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.fadingOut',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + colors[picked()]">
      <h1 [class]="styles.title">singleplayer</h1>
      <app-planet-nav
        label="Game modes"
        labels="near"
        [planets]="links()"
        [(picked)]="picked"
        [class]="styles.planets"
      />
      <section data-paper aria-live="polite" [class]="styles.card">
        <div [class]="styles.cardTop">
          <h2 [class]="styles.cardTitle">{{ names[picked()] }}</h2>
          <a
            appMenuSound
            [routerLink]="['/wiki', picked()]"
            [attr.aria-label]="'About ' + names[picked()]"
            [class]="styles.about"
            >?</a
          >
        </div>
        <p [class]="styles.text">{{ text() }}</p>
        <app-mode-records [mode]="picked()" />
      </section>
      <div [class]="styles.goPlace">
        <a
          appMenuSound
          [routerLink]="'/solo/' + picked()"
          [attr.aria-label]="'Play ' + names[picked()]"
          [class]="styles.go"
          >go</a
        >
      </div>
      <app-key-hints picks="mode" enter="go">
        <a
          appButton
          tone="secondary"
          size="sm"
          sound="back"
          aria-label="Back"
          [routerLink]="startMenu"
        >
          <span [class]="styles.escape">esc</span> back
        </a>
      </app-key-hints>
    </main>
  `,
})
export class SoloMenuPage {
  private readonly galaxy = inject(Galaxy);
  private readonly wiki = inject(WikiSettingsStore);
  private readonly backKey = inject(BackKey);
  private readonly nav = viewChild.required(PlanetNav);

  protected readonly colors = PLANET_COLORS;
  protected readonly names = GAME_MODE_NAMES;
  protected readonly startMenu = START_MENU;
  protected readonly picked = this.galaxy.pickedMode;
  protected readonly text = computed(() => this.wiki.fill(wikiPage(this.picked())?.summary ?? ''));
  protected readonly links = computed(() =>
    SOLO_MODES.map((mode) => ({
      name: mode,
      label: GAME_MODE_NAMES[mode],
      tag: this.wiki.fill(TAGS[mode]),
      path: `/solo/${mode}`,
      place: linkPlaceOf(MODES[mode].solo),
    })),
  );

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    title: cx(
      PLANET_COLORS.singleplayer,
      css({
        pos: 'absolute',
        stageX: { base: 20, _wide: 60 },
        insetBlockStart: { base: 'greetingTop', _wide: 'soloTitleTop' },
        transform: { base: 'rotate(-3deg)', _wide: 'rotate(-8deg)' },
        transformOrigin: 'top left',
        textStyle: 'galaxy.page',
        layerStyle: 'planetTitle',
        animationStyle: 'rise',
        after: 320,
      }),
    ),
    planets: css({ display: 'block', stageH: { base: 346, _wide: 0 }, flexShrink: '0' }),
    card: css(PICKED_CARD, { stageX: { _wide: 930 }, stageW: { _wide: 450 } }),
    cardTop: css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      w: 'full',
    }),
    about: css({
      display: 'grid',
      placeItems: 'center',
      w: 'control',
      h: 'control',
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'fg.default',
      textStyle: 'galaxy.action',
      _hover: { bg: 'fg.default', color: 'bg.canvas' },
    }),
    cardTitle: css({ textStyle: 'galaxy.card' }),
    text: css({ textStyle: 'galaxy.lead' }),
    goPlace: css({
      alignSelf: 'center',
      stagePt: { base: 20, _wide: 0 },
      stagePb: { base: 32, _wide: 0 },
    }),
    go: css({
      display: 'grid',
      placeItems: 'center',
      flexShrink: '0',
      pos: { _wide: 'absolute' },
      stageX: { _wide: 1210 },
      stageY: { _wide: 626 },
      stageW: { base: 130, _wide: 150 },
      stageH: { base: 130, _wide: 150 },
      rounded: 'full',
      bg: '[var(--planet)]',
      layerStyle: 'planetRing',
      color: 'sky.ink',
      textStyle: 'galaxy.title',
      rotate: '-8deg',
      animationStyle: 'pop',
      after: 520,
      transitionProperty: 'background-color, box-shadow, scale',
      transitionDuration: 'normal',
      _hover: { scale: '1.06' },
      _active: { scale: '0.98' },
    }),
    escape: css({ display: { base: 'none', _wide: { base: 'inline', _touch: 'none' } } }),
  };

  constructor() {
    this.galaxy.showWhileOpen('solo');
  }

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, START_MENU)) return;
    this.nav().onKey(event);
  }
}
