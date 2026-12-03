import type { Routes } from '@angular/router';
import { sessionGuard, welcomeGuard } from './core/auth/auth.guards';
import { MultiMenuPage } from './pages/multi-menu/multi-menu-page';
import { PatchNotesPage } from './pages/patch-notes/patch-notes-page';
import { ProfilePage } from './pages/profile/profile-page';
import { RankedPage } from './pages/ranked/ranked-page';
import { RoomListingPage } from './pages/room-listing/room-listing-page';
import { RoomPage } from './pages/room/room-page';
import { ScorePage } from './pages/score/score-page';
import { SettingsPage } from './pages/settings/settings-page';
import { SoloMenuPage } from './pages/solo-menu/solo-menu-page';
import { SprintPage } from './pages/sprint/sprint-page';
import { StartMenuPage } from './pages/start-menu/start-menu-page';
import { ResetPasswordPage } from './pages/reset-password/reset-password-page';
import { WelcomePage } from './pages/welcome/welcome-page';

export const routes: Routes = [
  {
    path: 'welcome',
    component: WelcomePage,
    canActivate: [welcomeGuard],
    title: 'Welcome · blubb.io',
  },
  { path: 'reset-password', component: ResetPasswordPage, title: 'New password · blubb.io' },
  { path: 'patch-notes', component: PatchNotesPage, title: 'Patch notes · blubb.io' },
  {
    path: '',
    canActivate: [sessionGuard],
    children: [
      { path: '', component: StartMenuPage, title: 'blubb.io' },
      { path: 'solo', component: SoloMenuPage, title: 'Singleplayer · blubb.io' },
      { path: 'solo/sprint', component: SprintPage, title: 'Sprint · blubb.io' },
      { path: 'solo/score', component: ScorePage, title: 'Highscore · blubb.io' },
      { path: 'multi', component: MultiMenuPage, title: 'Multiplayer · blubb.io' },
      { path: 'multi/ranked', component: RankedPage, title: 'Ranked · blubb.io' },
      { path: 'multi/rooms', component: RoomListingPage, title: 'Rooms · blubb.io' },
      { path: 'rooms/:roomId', component: RoomPage, title: 'Room · blubb.io' },
      { path: 'u/:username', component: ProfilePage, title: 'Profile · blubb.io' },
      { path: 'settings', component: SettingsPage, title: 'Configuration · blubb.io' },
    ],
  },
  { path: '**', redirectTo: '' },
];
