import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-game-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Game" mode="menu" [links]="links" />`,
})
export class GamePage {
  protected readonly links: PageLink[] = [{ label: 'Results', path: '/solo/results' }];
}
