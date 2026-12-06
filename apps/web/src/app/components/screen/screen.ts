import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { AudioService } from '../../core/audio/audio.service';
import { MenuSound } from '../../core/audio/menu-sound';
import { SettingsStore } from '../../core/settings/settings.store';
import { afterOtherListeners } from '../../core/time/timers';

export type PageMode =
  | 'menu'
  | 'multiplayer'
  | 'singleplayer'
  | 'config'
  | 'sprint'
  | 'highscore'
  | 'survival'
  | 'ranked'
  | 'rooms';

function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && !['checkbox', 'radio', 'range'].includes(target.type))
  );
}

@Component({
  selector: 'app-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound],
  host: { '(document:keydown)': 'goBack($event)' },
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
  // Where the back key goes, when it isn't the Back link's page
  readonly backKey = input<string | null>(null);

  private readonly router = inject(Router);
  private readonly settings = inject(SettingsStore);
  private readonly audio = inject(AudioService);
  private readonly backKeyTarget = computed(() => this.backKey() ?? this.back());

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
    survival: css({ textStyle: 'heading.hero', color: 'mode.survival' }),
    ranked: css({ textStyle: 'heading.hero', color: 'mode.ranked' }),
    rooms: css({ textStyle: 'heading.hero', color: 'mode.rooms' }),
  };
  protected readonly titleStyles = computed(() => this.titles[this.mode()]);

  // The back key (Escape unless rebound) goes back a page, as the Back link does.
  protected goBack(event: KeyboardEvent): void {
    const target = this.backKeyTarget();
    const bound = this.settings.settings().controls.back.includes(event.code);
    if (target === null || !bound || event.repeat) return;
    const typing = event.key.length === 1 && isTextField(event.target);
    if (typing || document.querySelector('[aria-modal="true"]') !== null) return;
    // A key being bound takes the key for itself.
    afterOtherListeners(() => {
      if (event.defaultPrevented) return;
      this.audio.play('menuBack');
      void this.router.navigateByUrl(target);
    });
  }
}
setTimeout(() => undefined);
