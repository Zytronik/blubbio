import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';

@Component({
  selector: 'app-ranked-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Ranked" mode="ranked" [links]="links" />`,
})
export class RankedPage {
  protected readonly links: PageLink[] = [{ label: 'Back', path: '/multi', back: true }];
}
