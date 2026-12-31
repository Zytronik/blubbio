import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import { adminGuard, restoresSession, sessionGuard, welcomeGuard } from './core/auth/auth.guards';
import { leaveGameGuard } from './core/game/leave-game.guard';
import { MultiMenuPage } from './pages/multi-menu/multi-menu-page';
import { SoloMenuPage } from './pages/solo-menu/solo-menu-page';
import { StartMenuPage } from './pages/start-menu/start-menu-page';
import { WelcomePage } from './pages/welcome/welcome-page';

function replayPage(): Promise<Type<unknown>> {
  return import('./pages/replay/replay-page').then((module) => module.ReplayPage);
}

function adminSoloPage(): Promise<Type<unknown>> {
  return import('./pages/admin-solo/admin-solo-page').then((module) => module.AdminSoloPage);
}

function watchSoloPage(): Promise<Type<unknown>> {
  return import('./pages/watch-solo/watch-solo-page').then((module) => module.WatchSoloPage);
}

export const routes: Routes = [
  {
    path: 'welcome',
    component: WelcomePage,
    canActivate: [welcomeGuard],
    title: 'Welcome · blubb.io',
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./pages/reset-password/reset-password-page').then(
        (module) => module.ResetPasswordPage,
      ),
    title: 'New password · blubb.io',
  },
  {
    path: 'app-passkey',
    loadComponent: () =>
      import('./pages/app-passkey/app-passkey-page').then((module) => module.AppPasskeyPage),
    title: 'Desktop app sign-in · blubb.io',
  },
  {
    path: 'patch-notes',
    canActivate: [restoresSession],
    loadComponent: () =>
      import('./pages/patch-notes/patch-notes-page').then((module) => module.PatchNotesPage),
    title: 'Patch notes · blubb.io',
  },
  {
    path: 'download',
    canActivate: [restoresSession],
    loadComponent: () =>
      import('./pages/download/download-page').then((module) => module.DownloadPage),
    title: 'Desktop app · blubb.io',
  },
  {
    path: 'wiki',
    canActivate: [restoresSession],
    loadComponent: () =>
      import('./pages/wiki-index/wiki-index-page').then((module) => module.WikiIndexPage),
    title: 'Wiki · blubb.io',
  },
  {
    path: 'wiki/:page',
    canActivate: [restoresSession],
    loadComponent: () => import('./pages/wiki/wiki-page').then((module) => module.WikiPage),
    title: 'Wiki · blubb.io',
  },
  {
    path: '',
    canActivate: [sessionGuard],
    children: [
      { path: '', component: StartMenuPage, title: 'blubb.io' },
      {
        path: 'channel',
        loadComponent: () =>
          import('./pages/channel/channel-page').then((module) => module.ChannelPage),
        title: 'Channel · blubb.io',
      },
      {
        path: 'notifications',
        loadComponent: () =>
          import('./pages/notifications/notifications-page').then(
            (module) => module.NotificationsPage,
          ),
        title: 'Notifications · blubb.io',
      },
      {
        path: 'roadmap',
        loadComponent: () =>
          import('./pages/roadmap/roadmap-page').then((module) => module.RoadmapPage),
        title: 'Roadmap · blubb.io',
      },
      { path: 'watch/:playerId', loadComponent: watchSoloPage, title: 'Watching · blubb.io' },
      {
        path: 'solo',
        component: SoloMenuPage,
        title: 'Singleplayer · blubb.io',
      },
      {
        path: 'solo/sprint',
        loadComponent: () =>
          import('./pages/sprint/sprint-page').then((module) => module.SprintPage),
        canDeactivate: [leaveGameGuard],
        title: 'Sprint · blubb.io',
      },
      {
        path: 'solo/highscore',
        loadComponent: () =>
          import('./pages/highscore/highscore-page').then((module) => module.HighscorePage),
        canDeactivate: [leaveGameGuard],
        title: 'Highscore · blubb.io',
      },
      {
        path: 'solo/survival',
        loadComponent: () =>
          import('./pages/survival/survival-page').then((module) => module.SurvivalPage),
        canDeactivate: [leaveGameGuard],
        title: 'Survival · blubb.io',
      },
      {
        path: 'multi',
        component: MultiMenuPage,
        title: 'Multiplayer · blubb.io',
      },
      {
        path: 'multi/ranked',
        loadComponent: () =>
          import('./pages/ranked/ranked-page').then((module) => module.RankedPage),
        canDeactivate: [leaveGameGuard],
        title: 'Ranked · blubb.io',
      },
      {
        path: 'multi/rooms',
        loadComponent: () =>
          import('./pages/room-listing/room-listing-page').then((module) => module.RoomListingPage),
        title: 'Rooms · blubb.io',
      },
      {
        path: 'rooms/:roomId',
        loadComponent: () => import('./pages/room/room-page').then((module) => module.RoomPage),
        canDeactivate: [leaveGameGuard],
        title: 'Room · blubb.io',
      },
      {
        path: 'u/:username',
        loadComponent: () =>
          import('./pages/profile/profile-page').then((module) => module.ProfilePage),
        title: 'Profile · blubb.io',
      },
      {
        path: 'replays/file',
        loadComponent: replayPage,
        title: 'Replay · blubb.io',
        data: { hideBadge: true },
      },
      {
        path: 'replays/:gameId',
        loadComponent: replayPage,
        title: 'Replay · blubb.io',
        data: { hideBadge: true },
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/settings/settings-page').then((module) => module.SettingsPage),
        title: 'Configuration · blubb.io',
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/admin/admin-page').then((module) => module.AdminPage),
        title: 'Admin · blubb.io',
      },
      {
        path: 'sprint',
        loadComponent: adminSoloPage,
        title: 'Running sprints · blubb.io',
        data: { mode: 'sprint' },
      },
      {
        path: 'sprint/:playerId',
        loadComponent: watchSoloPage,
        title: 'Watching a sprint · blubb.io',
        data: { mode: 'sprint' },
      },
      {
        path: 'highscore',
        loadComponent: adminSoloPage,
        title: 'Running highscore runs · blubb.io',
        data: { mode: 'highscore' },
      },
      {
        path: 'highscore/:playerId',
        loadComponent: watchSoloPage,
        title: 'Watching a highscore run · blubb.io',
        data: { mode: 'highscore' },
      },
      {
        path: 'survival',
        loadComponent: adminSoloPage,
        title: 'Running survival runs · blubb.io',
        data: { mode: 'survival' },
      },
      {
        path: 'survival/:playerId',
        loadComponent: watchSoloPage,
        title: 'Watching a survival run · blubb.io',
        data: { mode: 'survival' },
      },
      {
        path: 'ranked',
        loadComponent: () =>
          import('./pages/admin-ranked/admin-ranked-page').then((module) => module.AdminRankedPage),
        title: 'Running ranked matches · blubb.io',
      },
      {
        path: 'rooms',
        loadComponent: () =>
          import('./pages/admin-rooms/admin-rooms-page').then((module) => module.AdminRoomsPage),
        title: 'All rooms · blubb.io',
      },
      {
        path: 'rooms/:roomId',
        loadComponent: () =>
          import('./pages/admin-watch-match/admin-watch-match-page').then(
            (module) => module.AdminWatchMatchPage,
          ),
        title: 'Watching a game · blubb.io',
      },
      {
        path: 'messages',
        loadComponent: () =>
          import('./pages/admin-messages/admin-messages-page').then(
            (module) => module.AdminMessagesPage,
          ),
        title: 'Messages · blubb.io',
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./pages/admin-users/admin-users-page').then((module) => module.AdminUsersPage),
        title: 'Users · blubb.io',
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./pages/admin-settings/admin-settings-page').then(
            (module) => module.AdminSettingsPage,
          ),
        title: 'Game settings · blubb.io',
      },
      {
        path: 'devtools',
        loadComponent: () =>
          import('./pages/devtools/devtools-page').then((module) => module.DevtoolsPage),
        title: 'Devtools · blubb.io',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
