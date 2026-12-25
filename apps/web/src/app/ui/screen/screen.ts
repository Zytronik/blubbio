import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { BackKey, type BackTarget } from '../../core/navigation/back-key';

export type PageMode =
  | 'menu'
  | 'reading'
  | 'multiplayer'
  | 'singleplayer'
  | 'config'
  | 'sprint'
  | 'highscore'
  | 'survival'
  | 'ranked'
  | 'rooms'
  | 'roadmap';

@Component({
  selector: 'app-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound],
  host: { '[attr.title]': 'null', '(document:keydown)': 'goBack($event)' },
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
  readonly back = input<string | null>(null);
  readonly backKey = input<BackTarget | null>(null);

  private readonly backKeyHandler = inject(BackKey);
  private readonly backKeyTarget = computed(() => this.backKey() ?? this.back());

  protected readonly styles = {
    main: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      w: 'full',
      maxW: 'page',
      minH: 'screen',
      p: 'section',
    }),
    back: link(),
  };

  private readonly titles: Record<PageMode, string> = {
    menu: css({ textStyle: 'heading.hero', color: 'fg.default' }),
    reading: css({ textStyle: 'heading.screen', color: 'fg.default' }),
    multiplayer: css({ textStyle: 'heading.hero', color: 'mode.multiplayer' }),
    singleplayer: css({ textStyle: 'heading.hero', color: 'mode.singleplayer' }),
    config: css({ textStyle: 'heading.hero', color: 'mode.config' }),
    sprint: css({ textStyle: 'heading.hero', color: 'mode.sprint' }),
    highscore: css({ textStyle: 'heading.hero', color: 'mode.highscore' }),
    survival: css({ textStyle: 'heading.hero', color: 'mode.survival' }),
    ranked: css({ textStyle: 'heading.hero', color: 'mode.ranked' }),
    rooms: css({ textStyle: 'heading.hero', color: 'mode.rooms' }),
    roadmap: css({ textStyle: 'heading.hero', color: 'mode.roadmap' }),
  };
  protected readonly titleStyles = computed(() => this.titles[this.mode()]);

  protected goBack(event: KeyboardEvent): void {
    const target = this.backKeyTarget();
    if (target !== null) this.backKeyHandler.handle(event, target);
  }
}
