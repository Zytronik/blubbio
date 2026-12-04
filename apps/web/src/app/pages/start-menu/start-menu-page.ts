import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';
import { AuthStore } from '../../core/auth/auth.store';

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="blubb.io" mode="menu" [links]="links()" />`,
})
export class StartMenuPage {
  private readonly auth = inject(AuthStore);

  protected readonly links = computed<PageLink[]>(() => [
    { label: 'Multiplayer', path: '/multi' },
    { label: 'Singleplayer', path: '/solo' },
    { label: 'Configuration', path: '/settings' },
    { label: 'Patch notes', path: '/patch-notes' },
    ...(this.auth.isAdmin() ? [{ label: 'Admin', path: '/admin' }] : []),
  ]);
}
