import type { Routes } from '@angular/router';
import { sessionGuard, welcomeGuard } from './auth/auth.guards';
import { GamePage } from './pages/game-page';
import { MultiMenu } from './pages/multi-menu';
import { RankedPage } from './pages/ranked-page';
import { RoomListing } from './pages/room-listing';
import { RoomPage } from './pages/room-page';
import { ScorePage } from './pages/score-page';
import { SettingsPage } from './pages/settings-page';
import { SoloMenu } from './pages/solo-menu';
import { SoloResultsPage } from './pages/solo-results-page';
import { SprintPage } from './pages/sprint-page';
import { StartMenu } from './pages/start-menu';
import { ResetPasswordPage } from './welcome/reset-password-page';
import { WelcomePage } from './welcome/welcome-page';

/** The screens of the remake (`archive/v2-remake`), each with its own URL now. */
export const routes: Routes = [
  { path: 'welcome', component: WelcomePage, canActivate: [welcomeGuard], title: 'Welcome · blubb.io' },
  { path: 'reset-password', component: ResetPasswordPage, title: 'New password · blubb.io' },
  {
    // No spectators: every screen needs a user or a guest.
    path: '',
    canActivate: [sessionGuard],
    children: [
      { path: '', component: StartMenu, title: 'blubb.io' },
      { path: 'solo', component: SoloMenu, title: 'Singleplayer · blubb.io' },
      { path: 'solo/sprint', component: SprintPage, title: 'Sprint · blubb.io' },
      { path: 'solo/score', component: ScorePage, title: 'Highscore · blubb.io' },
      { path: 'solo/results', component: SoloResultsPage, title: 'Results · blubb.io' },
      { path: 'multi', component: MultiMenu, title: 'Multiplayer · blubb.io' },
      { path: 'multi/ranked', component: RankedPage, title: 'Ranked · blubb.io' },
      { path: 'multi/rooms', component: RoomListing, title: 'Rooms · blubb.io' },
      { path: 'rooms/:roomId', component: RoomPage, title: 'Room · blubb.io' },
      { path: 'settings', component: SettingsPage, title: 'Configuration · blubb.io' },
      { path: 'game', component: GamePage, title: 'Game · blubb.io' },
    ],
  },
  { path: '**', redirectTo: '' },
];
