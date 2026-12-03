import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AudioService } from './core/audio/audio.service';
import { AuthStore } from './core/auth/auth.store';
import { Toaster } from './components/toaster/toaster';
import { UserBadge } from './components/user-badge/user-badge';
import { WhatsNew } from './components/whats-new/whats-new';
import { SettingsStore } from './core/settings/settings.store';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Toaster, UserBadge, WhatsNew],
  template: `
    <app-user-badge />
    <router-outlet />
    <app-whats-new />
    <app-toaster />
  `,
})
export class App {
  constructor() {
    // Created here so the player's settings, volumes included, apply from the first screen.
    inject(SettingsStore);
    const auth = inject(AuthStore);
    const audio = inject(AudioService);
    effect(() => {
      if (auth.isAuthenticated()) audio.playMusic('menu');
      else audio.stopMusic();
    });
  }
}
