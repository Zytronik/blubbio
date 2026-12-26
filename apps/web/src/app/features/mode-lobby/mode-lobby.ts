import { ChangeDetectionStrategy, Component, contentChild, inject, input } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { GALAXY_PAGE_STYLES, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { BackKey, dialogOpen } from '../../core/navigation/back-key';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { ModeTitle } from '../../ui/mode-title/mode-title';
import { PlayButton } from '../../ui/play-button/play-button';
import { BackLink } from '../back-link/back-link';

const SINGLEPLAYER = '/solo';

@Component({
  selector: 'app-mode-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, KeyHints, ModeTitle],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + colors[mode()]">
      <app-mode-title menu="Singleplayer" [name]="mode()" />
      <ng-content />
      <app-key-hints [enter]="playButton() ? 'play' : null">
        <app-back-link [path]="singleplayer" />
      </app-key-hints>
    </main>
  `,
})
export class ModeLobby {
  readonly mode = input.required<SoloMode>();

  private readonly backKey = inject(BackKey);
  protected readonly playButton = contentChild(PlayButton);
  protected readonly colors = PLANET_COLORS;
  protected readonly singleplayer = SINGLEPLAYER;

  protected readonly styles = GALAXY_PAGE_STYLES;

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, SINGLEPLAYER)) return;
    if (dialogOpen() || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== 'Enter' || event.target !== document.body) return;
    event.preventDefault();
    this.playButton()?.press();
  }
}
