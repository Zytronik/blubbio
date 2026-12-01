import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Sprint" mode="sprint" [links]="links" />`,
})
export class SprintPage {
  protected readonly links: PageLink[] = [{ label: 'Play', path: '/game' }, { label: 'Back', path: '/solo' }];
}
