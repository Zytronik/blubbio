import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

/** Will hold its lobby, game and results on this one URL, like the sprint page. */
@Component({
  selector: 'app-score-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Highscore" mode="highscore" [links]="links" />`,
})
export class ScorePage {
  protected readonly links: PageLink[] = [{ label: 'Back', path: '/solo', back: true }];
}
