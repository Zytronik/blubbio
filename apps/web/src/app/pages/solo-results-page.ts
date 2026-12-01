import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-solo-results-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Results" mode="sprint" [links]="links" />`,
})
export class SoloResultsPage {
  protected readonly links: PageLink[] = [{ label: 'Again', path: '/solo/sprint' }, { label: 'Menu', path: '/solo' }];
}
