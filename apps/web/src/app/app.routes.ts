import type { Type } from '@angular/core';
import type { Routes } from '@angular/router';
import { adminGuard, sessionGuard, welcomeGuard } from './core/auth/auth.guards';
import { leaveGameGuard } from './core/game/leave-game.guard';
import { AdminMessagesPage } from './pages/admin-messages/admin-messages-page';
import { AdminPage } from './pages/admin/admin-page';
import { AdminRankedPage } from './pages/admin-ranked/admin-ranked-page';
import { AdminRoomsPage } from './pages/admin-rooms/admin-rooms-page';
import { AdminSettingsPage } from './pages/admin-settings/admin-settings-page';
import { AdminSoloPage } from './pages/admin-solo/admin-solo-page';
import { AdminUsersPage } from './pages/admin-users/admin-users-page';
import { RoadmapPage } from './pages/roadmap/roadmap-page';
import { AppPasskeyPage } from './pages/app-passkey/app-passkey-page';
import { ChannelPage } from './pages/channel/channel-page';
import { DevtoolsPage } from './pages/devtools/devtools-page';
import { AdminWatchMatchPage } from './pages/admin-watch-match/admin-watch-match-page';
import { WatchSoloPage } from './pages/watch-solo/watch-solo-page';
import { DownloadPage } from './pages/download/download-page';
import { HighscorePage } from './pages/highscore/highscore-page';
import { MultiMenuPage } from './pages/multi-menu/multi-menu-page';
import { NotificationsPage } from './pages/notifications/notifications-page';
import { PatchNotesPage } from './pages/patch-notes/patch-notes-page';
import { ProfilePage } from './pages/profile/profile-page';
import { RankedPage } from './pages/ranked/ranked-page';
import { RoomListingPage } from './pages/room-listing/room-listing-page';
import { RoomPage } from './pages/room/room-page';
import { SettingsPage } from './pages/settings/settings-page';
import { SoloMenuPage } from './pages/solo-menu/solo-menu-page';
import { SprintPage } from './pages/sprint/sprint-page';
import { SurvivalPage } from './pages/survival/survival-page';
import { StartMenuPage } from './pages/start-menu/start-menu-page';
import { ResetPasswordPage } from './pages/reset-password/reset-password-page';
import { WelcomePage } from './pages/welcome/welcome-page';
import { WikiIndexPage } from './pages/wiki-index/wiki-index-page';

function wikiPage(): Promise<Type<unknown>> {
  return import('./pages/wiki/wiki-page').then((module) => module.WikiPage);
}

function replayPage(): Promise<Type<unknown>> {
  return import('./pages/replay/replay-page').then((module) => module.ReplayPage);
}

export const routes: Routes = [
  {
    path: 'welcome',
    component: WelcomePage,
    canActivate: [welcomeGuard],
    title: 'Welcome · blubb.io',
  },
  { path: 'reset-password', component: ResetPasswordPage, title: 'New password · blubb.io' },
  { path: 'app-passkey', component: AppPasskeyPage, title: 'Desktop app sign-in · blubb.io' },
  { path: 'patch-notes', component: PatchNotesPage, title: 'Patch notes · blubb.io' },
  { path: 'download', component: DownloadPage, title: 'Desktop app · blubb.io' },
  { path: 'wiki', component: WikiIndexPage, title: 'Wiki · blubb.io' },
  { path: 'wiki/:page', loadComponent: wikiPage, title: 'Wiki · blubb.io' },
  {
    path: '',
    canActivate: [sessionGuard],
    children: [
      { path: '', component: StartMenuPage, title: 'blubb.io' },
      { path: 'channel', component: ChannelPage, title: 'Channel · blubb.io' },
      {
        path: 'notifications',
        component: NotificationsPage,
        title: 'Notifications · blubb.io',
      },
      { path: 'roadmap', component: RoadmapPage, title: 'Roadmap · blubb.io' },
      { path: 'watch/:playerId', component: WatchSoloPage, title: 'Watching · blubb.io' },
      { path: 'solo', component: SoloMenuPage, title: 'Singleplayer · blubb.io' },
      {
        path: 'solo/sprint',
        component: SprintPage,
        canDeactivate: [leaveGameGuard],
        title: 'Sprint · blubb.io',
      },
      {
        path: 'solo/highscore',
        component: HighscorePage,
        canDeactivate: [leaveGameGuard],
        title: 'Highscore · blubb.io',
      },
      {
        path: 'solo/survival',
        component: SurvivalPage,
        canDeactivate: [leaveGameGuard],
        title: 'Survival · blubb.io',
      },
      { path: 'multi', component: MultiMenuPage, title: 'Multiplayer · blubb.io' },
      {
        path: 'multi/ranked',
        component: RankedPage,
        canDeactivate: [leaveGameGuard],
        title: 'Ranked · blubb.io',
      },
      { path: 'multi/rooms', component: RoomListingPage, title: 'Rooms · blubb.io' },
      {
        path: 'rooms/:roomId',
        component: RoomPage,
        canDeactivate: [leaveGameGuard],
        title: 'Room · blubb.io',
      },
      { path: 'u/:username', component: ProfilePage, title: 'Profile · blubb.io' },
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
      { path: 'settings', component: SettingsPage, title: 'Configuration · blubb.io' },
    ],
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    children: [
      { path: '', component: AdminPage, title: 'Admin · blubb.io' },
      {
        path: 'sprint',
        component: AdminSoloPage,
        title: 'Running sprints · blubb.io',
        data: { mode: 'sprint' },
      },
      {
        path: 'sprint/:playerId',
        component: WatchSoloPage,
        title: 'Watching a sprint · blubb.io',
        data: { mode: 'sprint' },
      },
      {
        path: 'highscore',
        component: AdminSoloPage,
        title: 'Running highscore runs · blubb.io',
        data: { mode: 'highscore' },
      },
      {
        path: 'highscore/:playerId',
        component: WatchSoloPage,
        title: 'Watching a highscore run · blubb.io',
        data: { mode: 'highscore' },
      },
      {
        path: 'survival',
        component: AdminSoloPage,
        title: 'Running survival runs · blubb.io',
        data: { mode: 'survival' },
      },
      {
        path: 'survival/:playerId',
        component: WatchSoloPage,
        title: 'Watching a survival run · blubb.io',
        data: { mode: 'survival' },
      },
      { path: 'ranked', component: AdminRankedPage, title: 'Running ranked matches · blubb.io' },
      { path: 'rooms', component: AdminRoomsPage, title: 'All rooms · blubb.io' },
      {
        path: 'rooms/:roomId',
        component: AdminWatchMatchPage,
        title: 'Watching a game · blubb.io',
      },
      { path: 'messages', component: AdminMessagesPage, title: 'Messages · blubb.io' },
      { path: 'users', component: AdminUsersPage, title: 'Users · blubb.io' },
      { path: 'settings', component: AdminSettingsPage, title: 'Game settings · blubb.io' },
      { path: 'devtools', component: DevtoolsPage, title: 'Devtools · blubb.io' },
    ],
  },
  { path: '**', redirectTo: '' },
];
