import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-score-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Highscore" mode="highscore" [links]="links" />`,
})
export class ScorePage {
  protected readonly links: PageLink[] = [{ label: 'Back', path: '/solo', back: true }];
}
