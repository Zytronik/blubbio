import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import type { PickablePlanet, PlanetName } from '../../core/galaxy/galaxy';
import {
  CORNER_BUTTON,
  GALAXY_PAGE_STYLES,
  PAGE_TITLE,
  PAPER_CARD,
  PLANET_COLORS,
} from '../../core/galaxy/galaxy-page';
import { BackKey } from '../../core/navigation/back-key';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { PlanetNav, type PlanetLink } from '../../ui/planet-nav/planet-nav';
import { BackLink } from '../back-link/back-link';

export interface MenuPlanet<T> extends PlanetLink<T> {
  text: string;
  about: { label: string; path: string };
  go: string;
}

const START_MENU = '/';

@Component({
  selector: 'app-planet-menu',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, KeyHints, MenuSound, PlanetNav, RouterLink],
  host: { '(document:keydown)': 'onKey($event)' },
  template: `
    <main [class]="styles.stage + ' ' + colors[picked()]">
      <h1 [class]="styles.title + ' ' + colors[planet()]">{{ planet() }}</h1>
      <app-planet-nav
        [label]="label()"
        [planets]="planets()"
        [(picked)]="picked"
        [class]="styles.planets"
      />
      @if (shown(); as shown) {
        <section data-paper aria-live="polite" [class]="styles.card">
          <div [class]="styles.cardTop">
            <h2 [class]="styles.cardTitle">{{ shown.label }}</h2>
            <a
              appMenuSound
              [routerLink]="shown.about.path"
              [attr.aria-label]="shown.about.label"
              [class]="styles.about"
              >?</a
            >
          </div>
          <p [class]="styles.text">{{ shown.text }}</p>
          <ng-content />
        </section>
        <div [class]="styles.goPlace">
          <a appMenuSound [routerLink]="shown.path" [attr.aria-label]="shown.go" [class]="styles.go"
            >go</a
          >
        </div>
      }
      <app-key-hints [picks]="picks()" enter="go">
        <app-back-link [path]="startMenu" />
      </app-key-hints>
    </main>
  `,
})
export class PlanetMenu<T extends PickablePlanet> {
  readonly planet = input.required<PlanetName>();
  readonly label = input.required<string>();
  readonly picks = input.required<string>();
  readonly planets = input.required<readonly MenuPlanet<T>[]>();
  readonly picked = model.required<T>();

  private readonly backKey = inject(BackKey);
  private readonly nav = viewChild.required(PlanetNav);

  protected readonly colors = PLANET_COLORS;
  protected readonly startMenu = START_MENU;
  protected readonly shown = computed(() =>
    this.planets().find(({ name }) => name === this.picked()),
  );

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    title: css(PAGE_TITLE, {
      insetBlockStart: { _wide: 'menuTitleTop' },
      textStyle: 'galaxy.page',
      layerStyle: 'planetTitle',
    }),
    planets: css({ display: 'block', stageH: { base: 346, _wide: 0 }, flexShrink: '0' }),
    card: css(PAPER_CARD, { stageX: { _wide: 930 }, stageW: { _wide: 450 } }),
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
    go: css(CORNER_BUTTON),
  };

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, START_MENU)) return;
    this.nav().onKey(event);
  }
}
