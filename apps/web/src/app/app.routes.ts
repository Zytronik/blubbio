import type { Routes } from '@angular/router';
import { sessionGuard, welcomeGuard } from './core/auth/auth.guards';
import { MultiMenu } from './pages/multi-menu/multi-menu';
import { PatchNotesPage } from './pages/patch-notes/patch-notes-page';
import { ProfilePage } from './pages/profile/profile-page';
import { RankedPage } from './pages/ranked/ranked-page';
import { RoomListing } from './pages/room-listing/room-listing';
import { RoomPage } from './pages/room/room-page';
import { ScorePage } from './pages/score/score-page';
import { SettingsPage } from './pages/settings/settings-page';
import { SoloMenu } from './pages/solo-menu/solo-menu';
import { SprintPage } from './pages/sprint/sprint-page';
import { StartMenu } from './pages/start-menu/start-menu';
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
      { path: '', component: StartMenu, title: 'blubb.io' },
      { path: 'solo', component: SoloMenu, title: 'Singleplayer · blubb.io' },
      { path: 'solo/sprint', component: SprintPage, title: 'Sprint · blubb.io' },
      { path: 'solo/score', component: ScorePage, title: 'Highscore · blubb.io' },
      { path: 'multi', component: MultiMenu, title: 'Multiplayer · blubb.io' },
      { path: 'multi/ranked', component: RankedPage, title: 'Ranked · blubb.io' },
      { path: 'multi/rooms', component: RoomListing, title: 'Rooms · blubb.io' },
      { path: 'rooms/:roomId', component: RoomPage, title: 'Room · blubb.io' },
      { path: 'u/:username', component: ProfilePage, title: 'Profile · blubb.io' },
      { path: 'settings', component: SettingsPage, title: 'Configuration · blubb.io' },
    ],
  },
  { path: '**', redirectTo: '' },
];
