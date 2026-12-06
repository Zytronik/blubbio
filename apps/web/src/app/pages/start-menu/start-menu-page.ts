import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { PagePlaceholder, type PageLink } from '../../components/page-placeholder/page-placeholder';
import { AuthStore } from '../../core/auth/auth.store';
import { FriendsStore } from '../../core/channel/friends.store';

@Component({
  selector: 'app-start-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PagePlaceholder],
  template: `<app-page-placeholder title="blubb.io" mode="menu" [links]="links()" />`,
})
export class StartMenuPage {
  private readonly auth = inject(AuthStore);
  private readonly friends = inject(FriendsStore);

  protected readonly links = computed<PageLink[]>(() => {
    const requests = this.friends.incomingCount();
    return [
      { label: 'Multiplayer', path: '/multi' },
      { label: 'Singleplayer', path: '/solo' },
      { label: requests > 0 ? `Channel (${requests})` : 'Channel', path: '/channel' },
      { label: 'Configuration', path: '/settings' },
      { label: 'Wiki', path: '/wiki' },
      { label: 'Patch notes', path: '/patch-notes' },
      ...(this.auth.isAdmin() ? [{ label: 'Admin', path: '/admin' }] : []),
    ];
  });

  // For the count of friend requests
  constructor() {
    void this.friends.load();
  }
}
