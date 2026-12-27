import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  inject,
  input,
} from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { GALAXY_PAGE_STYLES, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { BackKey, dialogOpen } from '../../core/navigation/back-key';
import { EnterAction } from '../../core/navigation/enter-action';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { ModeTitle } from '../../ui/mode-title/mode-title';
import { BackLink } from '../back-link/back-link';

const SINGLEPLAYER = { name: 'Singleplayer', path: '/solo' };
const MULTIPLAYER = { name: 'Multiplayer', path: '/multi' };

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
      <app-mode-title [menu]="menu().name" [name]="mode()" />
      <ng-content />
      <app-key-hints [enter]="enter()?.does() ?? null">
        <app-back-link [path]="menu().path" />
      </app-key-hints>
    </main>
  `,
})
export class ModeLobby {
  readonly mode = input.required<SoloMode | 'ranked'>();

  private readonly backKey = inject(BackKey);
  protected readonly enter = contentChild(EnterAction);
  protected readonly colors = PLANET_COLORS;
  protected readonly menu = computed(() => (this.mode() === 'ranked' ? MULTIPLAYER : SINGLEPLAYER));

  protected readonly styles = GALAXY_PAGE_STYLES;

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, this.menu().path)) return;
    if (dialogOpen() || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== 'Enter' || event.target !== document.body) return;
    event.preventDefault();
    this.enter()?.press();
  }
}
