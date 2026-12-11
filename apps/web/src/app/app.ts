import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AudioService } from './core/audio/audio.service';
import { DEVTOOLS_WINDOW, DevtoolsLink } from './core/devtools/devtools-link';
import { AuthStore } from './core/auth/auth.store';
import { LeaveGameDialog } from './features/leave-game-dialog/leave-game-dialog';
import { RankedQueue } from './features/ranked-queue/ranked-queue';
import { ReplayDrop } from './ui/replay-drop/replay-drop';
import { Toaster } from './features/toaster/toaster';
import { UserBadge } from './features/user-badge/user-badge';
import { WhatsNew } from './features/whats-new/whats-new';
import { SettingsStore } from './core/settings/settings.store';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, LeaveGameDialog, RankedQueue, ReplayDrop, Toaster, UserBadge, WhatsNew],
  template: `
    @if (devtoolsWindow) {
      <router-outlet />
    } @else {
      <app-user-badge />
      <router-outlet />
      <app-whats-new />
      <app-ranked-queue />
      <app-leave-game-dialog />
      <app-replay-drop />
    }
    <app-toaster />
  `,
})
export class App {
  protected readonly devtoolsWindow = window.name === DEVTOOLS_WINDOW;

  constructor() {
    inject(SettingsStore);
    inject(DevtoolsLink);
    const auth = inject(AuthStore);
    const audio = inject(AudioService);
    effect(() => {
      if (auth.isAuthenticated() && !this.devtoolsWindow) audio.playMusic('menu');
      else audio.stopMusic();
    });
  }
}
