import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../audio/menu-sound';

/** The menu or game mode a screen belongs to; picks its color (`mode.*`). */
export type PageMode =
  | 'menu'
  | 'multiplayer'
  | 'singleplayer'
  | 'config'
  | 'sprint'
  | 'highscore'
  | 'ranked'
  | 'rooms';

export interface PageLink {
  label: string;
  path: string;
  /** Goes back a level: plays the back sound */
  back?: boolean;
}

/**
 * Stand-in for a screen that isn't built yet: its name in its mode's color, the actions projected
 * into it, and links to where it leads, so every screen can be reached. Goes away screen by screen.
 */
@Component({
  selector: 'app-page-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound],
  template: `
    <main [class]="styles.main">
      <h1 [class]="titleStyles()">{{ title() }}</h1>
      <p [class]="styles.note">Not built yet.</p>
      <ng-content />
      @if (links().length > 0) {
        <nav [class]="styles.links" aria-label="Go to">
          @for (link of links(); track link.path) {
            <a
              [routerLink]="link.path"
              [class]="styles.link"
              [appMenuSound]="link.back ? 'back' : 'front'"
              >{{ link.label }}</a
            >
          }
        </nav>
      }
    </main>
  `,
})
export class PagePlaceholder {
  readonly title = input.required<string>();
  readonly mode = input<PageMode>('menu');
  readonly links = input<PageLink[]>([]);

  protected readonly styles = {
    main: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      minH: 'screen',
      p: 'section',
    }),
    note: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    links: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    link: css({
      textStyle: 'body.label',
      textDecoration: 'underline',
      _hover: { color: 'accent.default' },
    }),
  };

  private readonly titles: Record<PageMode, string> = {
    menu: css({ textStyle: 'heading.hero', color: 'fg.default' }),
    multiplayer: css({ textStyle: 'heading.hero', color: 'mode.multiplayer' }),
    singleplayer: css({ textStyle: 'heading.hero', color: 'mode.singleplayer' }),
    config: css({ textStyle: 'heading.hero', color: 'mode.config' }),
    sprint: css({ textStyle: 'heading.hero', color: 'mode.sprint' }),
    highscore: css({ textStyle: 'heading.hero', color: 'mode.highscore' }),
    ranked: css({ textStyle: 'heading.hero', color: 'mode.ranked' }),
    rooms: css({ textStyle: 'heading.hero', color: 'mode.rooms' }),
  };
  protected readonly titleStyles = computed(() => this.titles[this.mode()]);
}
