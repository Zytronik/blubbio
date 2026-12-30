import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AudioService } from './core/audio/audio.service';
import { DiscordStatus, canShowOnDiscord } from './core/desktop/discord-status';
import { DevtoolsLink, inDevtoolsWindow } from './core/devtools/devtools-link';
import { PlayDevice } from './core/game/play-device';
import { OpenProfile } from './core/profiles/open-profile';
import { ProfileFlight } from './core/profiles/profile-flight';
import { Galaxy } from './core/galaxy/galaxy';
import { AuthStore } from './core/auth/auth.store';
import { GalaxyLinks } from './features/galaxy-links/galaxy-links';
import { GalaxySky } from './features/galaxy-sky/galaxy-sky';
import { HomewardPicture } from './features/homeward-picture/homeward-picture';
import { LeaveGameDialog } from './features/leave-game-dialog/leave-game-dialog';
import { PlayerBadge } from './features/player-badge/player-badge';
import { ProfilePreview } from './features/profile-preview/profile-preview';
import { RankedQueue } from './features/ranked-queue/ranked-queue';
import { ReplayDrop } from './ui/replay-drop/replay-drop';
import { Toaster } from './features/toaster/toaster';
import { UserBadge } from './features/user-badge/user-badge';
import { WhatsNew } from './features/whats-new/whats-new';
import { SettingsStore } from './core/settings/settings.store';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    GalaxyLinks,
    GalaxySky,
    HomewardPicture,
    LeaveGameDialog,
    PlayerBadge,
    ProfilePreview,
    RankedQueue,
    ReplayDrop,
    Toaster,
    UserBadge,
    WhatsNew,
  ],
  host: { '[style.--longest-wait]': "galaxy.returned() ? '180ms' : null" },
  template: `
    @if (devtoolsWindow) {
      <router-outlet />
    } @else {
      <app-galaxy-sky />
      <app-user-badge />
      <app-player-badge />
      <router-outlet />
      <app-galaxy-links />
      <app-whats-new />
      <app-ranked-queue />
      @if (openProfile.shown(); as username) {
        <app-profile-preview [username]="username" />
      }
      @if (flight.homeward(); as homecoming) {
        <app-homeward-picture [homecoming]="homecoming" />
      }
      <app-leave-game-dialog />
      <app-replay-drop />
    }
    <app-toaster />
  `,
})
export class App {
  protected readonly devtoolsWindow = inDevtoolsWindow();
  protected readonly openProfile = inject(OpenProfile);
  protected readonly flight = inject(ProfileFlight);
  protected readonly galaxy = inject(Galaxy);

  constructor() {
    inject(SettingsStore);
    inject(DevtoolsLink);
    inject(PlayDevice);
    if (!this.devtoolsWindow && canShowOnDiscord()) inject(DiscordStatus);
    const auth = inject(AuthStore);
    const audio = inject(AudioService);
    effect(() => {
      if (auth.isAuthenticated() && !this.devtoolsWindow) audio.playMusic('menu');
      else audio.stopMusic();
    });
  }
}
