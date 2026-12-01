import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../layout/page-placeholder';

@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="Configuration" mode="config" [links]="links" />`,
})
export class SettingsPage {
  protected readonly links: PageLink[] = [{ label: 'Back', path: '/' }];
}
