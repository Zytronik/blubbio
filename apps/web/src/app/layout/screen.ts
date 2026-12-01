import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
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

/** A screen of the game: its title in its mode's color, the content, and a way back. */
@Component({
  selector: 'app-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound],
  template: `
    <main [class]="styles.main">
      <h1 [class]="titleStyles()">{{ title() }}</h1>
      <ng-content />
      @if (back(); as back) {
        <a [routerLink]="back" appMenuSound="back" [class]="styles.back">Back</a>
      }
    </main>
  `,
})
export class Screen {
  readonly title = input.required<string>();
  readonly mode = input<PageMode>('menu');
  /** Where Back leads; no link when `null` */
  readonly back = input<string | null>(null);

  protected readonly styles = {
    main: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      w: 'full',
      maxW: 'settings',
      minH: 'screen',
      p: 'section',
    }),
    back: link(),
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
