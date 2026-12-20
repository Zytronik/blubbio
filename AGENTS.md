# AGENTS.md

Rules for AI agents. Anything not here: read the code.

## Project

blubb.io, a multiplayer bubble-shooter. English UI. Turborepo, npm workspaces, Node 26.

- `apps/api`: NestJS 12, REST under `/api` (Swagger at `/api`), socket.io, TypeORM + Postgres
  (Neon), Vercel Blob. Long-running Docker container on DigitalOcean.
- `apps/web`: Angular 22 zoneless, NgRx SignalStore, Panda CSS, on Vercel. Dev server proxies
  `/api` and `/socket.io` to :3000; in production the API is `environment.apiUrl`.
- `packages/game`: the game's rules, the engine both apps run. Plain TypeScript, no framework
  imports.
- `packages/visuals`: draws the game with Pixi, for the web app. Colors come in from the app.
- `packages/shared`: everything else both apps share: accounts, rooms, player settings. Plain
  TypeScript, no framework imports.

Game design, its history and open ideas: `docs/game-design.md`. Read it before gameplay work.

## Commands

Root: `npm run dev` (migrates first), `build`, `typecheck`, `test`, `lint`, `lint:fix`, `format`.
Storybook: `npm run storybook`. The tests that run in a browser need `npx playwright install`
once. npm only; never edit `package-lock.json` by hand. API
config: `apps/api/.env` (see `.env.example`); never commit secrets.

## Code

- Explicit return types; no `any` (use `unknown` and narrow).
- Our own lint rules (`tools/lint/blubbio.mjs`, oxlint `jsPlugins`) check what used to be prose
  here: deterministic `packages/game`, framework-free packages, web layers (`core/` < `ui/` <
  `features/` < `pages/`, a page keeps its parts), no raw timers or socket listeners in ui, features
  and pages (`core/time/timers.ts`, `keepWatching`) or in the API (`KeyedTimers`), browser storage
  only through `core/storage/storage.ts`, a pending state through `toasts.attempt` /
  `whilePending`, socket requests through `SocketService.ask`, players found by name through
  `Players`, exported parsers returning `Parsed<T>`, `isRegistered()`, no JSDoc, no
  lint-disable comments and no comment that excuses code, such as a TODO
  or one explaining a cast. A rule that never fits a package is off in its `.oxlintrc.json`. When an agent needs correcting, prefer a
  rule there (with a message that says what to do instead) over a line here.
- Prettier-formatted (`npm run format`).
- No comments (`no-comments`), except in the API's migrations, which never change: what a comment
  would say goes in a name, a type (`Ms`, `Percent`, `Tenths` from `packages/game`; `IsoTime`,
  `BySeat` from `packages/shared`; `PerformanceTime` in the web app), a test, or `docs/` for the
  why of a design (`api.md`, `web.md`, `visuals.md` for what each app's code can't say).
- Everything crossing the network has a shared type in `packages/shared` (game data in
  `packages/game`); change it first.
- Data from outside is parsed into its type, never checked and then cast: a shared `…Error`
  check becomes a parser next to its type with `parserFrom` (`Parsed<T>`).
- No dead code or unused exports. Logic used twice becomes one helper (rules in `packages/shared`,
  API helpers in `common/`, web helpers in `core/`). Prefer the simplest code that reads well.
- A bug fix comes with a test that fails without the fix, so the bug can't come back: a Vitest
  test in `packages/*` or the API, or a story with a `play` check in the web app. Undo the fix
  once and watch the test fail. CI's PR rules refuse a `fix` PR that changes no test, unless it
  has the `no regression test` label and says why no test can catch it.
- With every change, keep Swagger and Storybook current: each route documents its error responses
  (`@Api…Response`), every web component has one story per state, and the
  `src/stories/*.mdx` docs list the current tokens.

## Game

- The rules live in `packages/game`: plain data and pure functions, the same in the
  browser and on the server. Time only comes in as an argument, in whole ms of game time.
- Deterministic on every JS engine: no `Math.random`, clocks, `Math.sin` / `Math.cos` or other
  functions engines may round differently. `step` never changes the state it gets. The rules'
  tests run in Node, Chromium, Firefox and WebKit, so a rule that behaves differently in one of
  them fails there.
- Tunables (attack table, messiness, delays) live in `GameSettings` as data, never in code:
  every replay carries its settings, so changing them never breaks one. What each does and which
  modes use it: `docs/game-settings.md`. A game's `levels` change its rows, delays, pushed rows
  and points as it goes; a player's options (a head start) only ever become settings
  (`applyOptions`).
- Each mode has one line of settings (`mode_settings` rows, each in a `seasons` row); versus' are the
  ranked ones, which rooms play as `standard` (`LOBBY_MODES`). Each setting has a scope
  (`SettingField.scope`): `global` (one value for every mode, the Global tab), `mode`, `lobby`
  (only a room's host changes it) or `fixed`. Admins edit them at `/admin/settings`
  (`packages/shared/src/game-settings.ts`), checked by `gameSettingsError` within
  `SETTING_FIELDS`' limits and what the mode needs. A mode plays its latest
  `mode_settings` row, new only when a save changes it (`GameSettingsService`, in memory). Games
  start from `GET /api/game-settings/:mode` and name it (`settingsId`); a room's match
  keeps its first round's. `SPRINT_SETTINGS` / `VERSUS_SETTINGS` were only the starting values.
- Raise `GAME_RULES_VERSION` when the same inputs could play out differently; the engine's
  snapshot test fails then. Run `npm run game:freeze` first, so replays of the old rules stay
  watchable (`docs/replays.md`). Engine tests use Vitest.

## Wiki

- `wiki/*.md` (repo root) is the players' wiki, in the game at `/wiki` (open to everyone), listed
  in `core/wiki/wiki-pages.ts`. A page: `# Title`, a first paragraph that is its short form
  (hovers, the index), then the rest, ending in `## Game design`: Simon's own notes, never
  rewritten as rules. Links between pages are `page.md#heading`, as on GitHub.
- `wiki/glossary.md` holds the game's terms; every game setting has one entry naming its key
  (`` `bagSize` ``). The shared wiki test checks that and every link.
- A value admins tune is never typed into a page: `{mode.key}` (`fillWiki`, `WikiSettingsStore`)
  shows the live setting, so the page can't go stale. For that, `GET /api/game-settings/:mode`
  needs no session.
- The wiki is for players: admin pages and tools (the devtools, editing games) stay out of it and
  live only here and in `docs/`; the shared wiki test refuses a page that mentions them.
- `<app-wiki-hint>` is the **?** for a setting's glossary entry (`setting`): the short form on
  hover or focus, the page on click.

## Accounts

- Roles `guest`, `user` and `admin` (`users.role`; an admin is a user with the admin pages), no
  spectators: every screen but `/welcome`, `/reset-password`, `/patch-notes` and `/wiki` needs a session.
  "Has an account" is `isRegistered()`, never `role === 'user'`.
- Users: 15-min access JWT in memory, rotating refresh token in the httpOnly cookie
  `blubbio_refresh`. Guests: 12-h JWT, nothing stored, kept in `sessionStorage`.
- Usernames unique regardless of case, not starting with `Guest-`. Email optional, unverified.
- No mail server: `npm run user:reset-link -w api -- <name or email>` makes a reset link.
- Passkeys (`@simplewebauthn`, `passkeys` table) sign users in like a password does: the same ban
  check and session (`AuthService.signIn`). Their site is `WEB_URL`'s host, so they work in
  production and on localhost, not on preview URLs. The challenge travels in a 2-minute token
  signed with its own key, so the API keeps no state between options and answer. A password stays
  required; resets and bans leave passkeys alone (a banned account is refused at sign-in).
- Guards: `@SignedIn()` (any session), `@UsersOnly()` (users and admins) and `@AdminOnly()`, each
  with its Swagger responses; `@CurrentUser()`. Web: `sessionGuard`, `adminGuard`.

## Admin

- `/admin` (web, `adminGuard`): the game modes with what's running, then a page per mode
  (`/admin/sprint`, `/admin/highscore`, `/admin/survival`, `/admin/ranked` for the ranked matches
  on), `/admin/rooms` (every room, private and ranked ones too, with its players) and `/admin/settings` (the game settings: Global, then Ranked and each
  solo mode's own). The pages reload every few
  seconds (`liveResource`, `core/api/live.ts`).
- `/admin/users`: every account, searchable, with promote/demote, ban/unban, delete (with their
  games) and a password reset link to send. Admins can't demote, ban or delete themselves.
- The levels editor on `/admin/settings` can write the table from curves (`levelsFromCurves`,
  `packages/shared/src/level-curves.ts`); only the table is saved.
- API under `/api/admin` (`@AdminOnly()`): `rooms` (`AdminRoom`), `games` (`RunningGame`),
  `game-settings` (`ModeSettings` per mode, `PUT /:mode`, `PUT /global` into every mode) and `users` (`AdminUser`,
  `/:id/role`, `/:id/ban`, `/:id/reset-link`). A ban (`users.banned_at`)
  blocks login and refresh and ends the refresh tokens; role changes and bans reach an open
  session with its next refresh (≤ 15 min).
- Admins watch running solo games (`/admin/<mode>/:playerId`) and room matches, ranked ones
  included (`/admin/rooms/:roomId`), live. Protocol in `packages/shared/src/watch.ts`; who may watch is
  `canWatch()`. A solo game streams itself (`GameView`): `solo:start` (mode, settings id, options,
  seed, handling; again on restart), `solo:progress` every 250 ms (new inputs and the game time
  they're complete up to) and `solo:end`; `RunningGamesService` keeps it in memory. `SoloWatcher`
  plays it again about 600 ms behind on the shared `<app-game-stage>`. A match's watchers get its
  inputs, ticks and end as `watched:*` events; `MatchWatch` shows it in `<app-versus-view>` a grace
  plus a tick behind, so nothing rewinds. A new solo mode streams its games the same way and gets
  its admin page.
- Devtools: an admin's own shortcut (the `devtools` control, F2 by default; `ADMIN_ACTIONS` are
  shown only to admins in Settings) opens `/admin/devtools` in a window of its own. Every tab
  where an admin watches or plays a game shares it over a `BroadcastChannel`
  (`DevtoolsLink.share`); the window shows each board live and sends edits back through that tab.
- An edit (`GameEdit`, `packages/game/src/edit.ts`: a cell, the current, held or queued bubble,
  garbage, rainbow, combo, level) is an input like any other, so replays and every client play it
  alike: `watch:edit` (admins) sends it to the player's browser in a solo game (`solo:edit`,
  applied at its own game time) or to the referee in a match (`acceptEdit`). Edits that don't fit
  the game do nothing. An edited solo game counts for no leaderboard or news; an edited ranked
  match moves no rating (`MatchService.edited`).

## Channel

- `/channel` (web): stats (`GET /api/channel/stats`: online, playing, registered players, games
  and playtime, a match once), news (`news` rows, written when a new best reaches the global top
  `NEWS_RANK`), player search (`GET /api/players/search`) and friends. Types:
  `packages/shared/src/social.ts`.
- Friends ask and accept (`friendships`, one row per pair, `accepted_at` null while it's a
  request); users only. `GET /api/friends`, `POST` a username (asks, or accepts their request),
  `DELETE /:username` (ends it, takes back or turns down). `FriendsStore` holds them for the
  channel, profiles (`<app-friend-button>`) and the start menu's count of requests.
- What friends do is `PlayerActivity` (`PresenceService`, from the sockets, rooms and running solo
  games): offline, menus, a solo game (watch it at `/watch/:playerId`: `canWatch` lets friends
  watch) or a room (join it, as a watcher while it plays; a private one only by name, no id); an
  offline friend shows when they were last online (`users.last_online_at`). The
  channel reloads it every few seconds. A friend coming online (not back from a reload) reaches
  their friends as `friend:online`; `FriendAlerts` toasts it, after the game if the player is in
  one (those who came online meanwhile in one toast), unless turned off (`notifications` in their
  settings, on the Profile tab).

## Roadmap

- `/roadmap` (web): the roadmap (requests in `now`, `planned` and `shipped`, `ROADMAP_COLUMNS`) and
  players' feature requests below it, sorted by votes or newest. Types:
  `packages/shared/src/roadmap.ts`; one status per request (`FeatureStatus`) puts it on the roadmap
  or in the list, so the two never need syncing.
- Users post (`POST /api/roadmap`, with their own vote) and vote (`PUT|DELETE
/api/roadmap/:id/vote`, one per player: `feature_votes`' key); guests only read. Admins set the
  status (`PUT /api/admin/roadmap/:id/status`; `shipped` keeps the `APP_VERSION` it shipped in) and
  delete (`DELETE /api/admin/roadmap/:id`), from the same list, which shows them every request.

## Rooms

- Multiplayer rooms over socket.io (`RoomsGateway`), in memory: one API instance. Events are typed
  in `packages/shared/src/rooms.ts` (`RoomClientEvents`, `RoomServerEvents`); handlers answer
  through the ack with a `RoomResult`. Sockets log in with the access token (`auth.token`).
- One room per player; a player's tabs act as one; a dropped connection keeps its seat for 15 s
  (`RoomPlayer.reconnectBy`, server time; `<app-reconnect-notice>` counts it down in a match).
  The host edits settings, kicks between games (no way back into that room), hands over the
  room, starts and ends games; when the host leaves, the next player is host. Admins in a room
  may do all of that too (`canManageRoom`).
- The host picks what the room plays (`Room.game`, `room:mode` and `room:game`): `standard`
  versus from ranked's settings, or a race of sprint, highscore or survival from that mode's
  (`LOBBY_MODES`), and may change every setting but the fixed ones (`roomGameError`). A race
  sends no garbage (`roundSettings`) and is won by the first board to win, or the last standing.
- A room holds up to 8 (`ROOM_LIMITS.players`); `ROOM_LIMITS.seats` (2, until free-for-all
  targeting is designed) of them play, the rest watch the match live (`MatchWatch`). Players take
  or leave a seat (`room:play`) and get ready (`room:ready`) between matches; the host starts
  once every seat is ready (`canStartGame`). Players bring their aim handling
  (`RoomPlayer.handling`): it's part of the game, so every board plays with its owner's.
- A match is rounds until one player has won `settings.firstTo` (1–100, as in v1's ranked). The
  room keeps `series` (players by seat, wins, round); the gateway starts the next round after
  `ROUND_PAUSE_MS` with the score on screen, and a player leaving ends the series (and loses
  it). What a round's end or a player leaving does to the series is `afterRound` /
  `afterLeaving` (`packages/shared/src/rooms.ts`); the gateway only acts on it. `MatchService` keeps the finished rounds and records the whole match as one `versus` game
  when it ends; if the host ends it, its finished rounds are kept with no winner (`ended`).
- Web: `SocketService` holds the one connection, `RoomsStore` the listing and the player's room.

## Ranked

- Rules in `packages/shared/src/ranked.ts` and `glicko.ts`: Glicko-2 (`rate`, one match per
  period; a day away grows the deviation, `idle`), v1's 16 ranks by share of ranked players
  (`RANKS`, `ladderOf`; `FIXED_LADDER` until `MIN_LADDER_PLAYERS`), unranked while the
  deviation is at least `UNRANKED_DEVIATION`, and matchmaking (`pairQueue`: the longest waiting
  first, the rating gap growing with the wait).
- API: `RankedService` (`ranked_ratings`, one row per player from their first ranked match; the
  ladder in memory; `GET /api/ranked/me|games|leaderboard`), the profile's `ranked` standing.
  Matchmaking is `MatchmakingService` in the rooms module, in memory: `ranked:join` / `ranked:leave`
  (users only), paired every second, offline players skipped and dropped after the reconnect
  grace. A pair gets a ranked room (`Room.ranked`: nobody manages, joins or changes seats; first to
  `RANKED_FIRST_TO`, versus' settings, whose season it keeps in `Room.season`),
  `ranked:found` for the VS screen and its first round after `VS_SCREEN_MS`. Leaving loses it. At
  the end both ratings move (`settle`), the games keep the change (`games.rating_change`) and their
  season, and each player gets `ranked:result`.
- Web: `RankedStore` (root, from the start) keeps the queue wherever the player is; solo modes stay
  playable while waiting, and a found match stops them and opens `/multi/ranked`.
  `<app-ranked-queue>` shows the wait away from that page; `<app-rank-badge>` and
  `<app-ranked-standing>` show ranks (colors `rank.*`).

## Matches

- Model and tuning: `docs/multiplayer.md`. Only `PlayerInput`s and their time cross the network;
  every client and the server play all boards from them as one match (`packages/game/src/match.ts`).
  Events: `MatchClientEvents`, `MatchServerEvents` (`packages/shared/src/match.ts`).
- Server: `MatchService` (api) runs a `Referee` per room. It times inputs within each player's
  input grace and every `MATCH_TICK_MS` plays what can no longer change, with a hash for clients to
  check. It records `versus` games for registered players. Each round after the first starts
  every board with the rainbow meter it carried over (`MatchStart.rainbows`, `nextRoundRainbow`).
- Clients: `MatchClient` rolls back for late inputs and resyncs with `match:sync`. Web, in
  `core/rooms/`: `ClockService` (the server's clock), `MatchService` (the room's match), played
  as a `MatchPlayback`: `MatchSession` for a player, `MatchWatch` for a watcher; the screen is
  `VersusView`.
- `INPUT_GRACE_MS.max` plus a player's lag must stay below every versus level's `garbageDelay`
  (`MIN_VERSUS_GARBAGE_DELAY_MS`).

## Games and stats

- `GameSession` records a game's inputs; `summarizeReplay` (`packages/game`) counts the stats every
  mode shares from the replay. The browser shows them; `POST /api/games` (users only) plays the
  game again with the mode's own settings and stores its own count, never the browser's.
- Only finished solo games are saved (`SOLO_FINISH`): a sprint that reached its target, a
  highscore run that lasted its whole time limit, a survival run that died. A topped-out sprint or
  highscore run is only offered as a download, and a reset or a run left midway is gone. Each new
  mode decides this anew. The submission carries the game's end (`duration`), since a run can end
  after its last input; the server plays to it, at most the time limit or `MAX_SOLO_DURATION_MS`.
- Options (`SoloOptions`, `packages/game`) are the player's picks before a run, among those the
  mode offers (`chosenOptionsError`): a head start (where on the levels to start) on survival.
  `applyOptions` makes them plain settings, so the replay keeps those; `games.head_start_ms`
  keeps the choice for the leaderboard's column.
- All modes: `games` (one row per finished game, stats as jsonb). Solo modes: `solo_bests`, one row
  per player and season, indexed by `result` (`soloResult`: a sprint's time, a highscore's points,
  the time a survival run reached; which is better: `SOLO_RANKING`), which the leaderboards read.
  One page per mode shares the solo parts (`SoloRun`, `<app-game-view>`, `<app-solo-results>`,
  `<app-solo-leaderboard>`).
- Leaderboards: Me (users: their own games; guests: `localStorage` only), National and Global,
  per season: a `seasons` row, holding every settings version saved while it runs (`solo_bests`,
  `mode_settings.season_id`; `GET /api/solo/:mode/seasons|leaderboard|mine`, `?season=` for an
  older one). Saving settings keeps the season: while in alpha, every mode stays in its Alpha
  Stage; a new season is a new `seasons` row. Leaderboards and profiles pick one with
  `<app-season-picker>`.
  Only registered players' games reach the database. A player's country (ISO code in the session)
  is looked up from the IP (`CountryLookup`, `do-connecting-ip`) at registration, on login when
  missing, and when a guest starts; `solo_bests.country` copies it for an indexed national board.

## Replays

- Format, storage and freezing: `docs/replays.md`. One `replays` row per game, shared by every
  player's `games` row (`replay_id`, `seat`); it keeps each board's inputs with the garbage sent
  to it, so a viewer plays only the boards it shows. Every replay is kept; every session can watch.
- A replay is a whole match: `ReplayFile.rounds` in order, each with its seed, winner and boards
  (`replays.rounds`, `wins`). A solo game is a match of one round.
- `.bbr` files (`packages/shared/src/replays.ts`) are what players download and drop in. A file is
  only ever watched, never submitted.
- Web: `/replays/:gameId` and `/replays/file` (`ReplayFileStore`), played by `ReplayPlayer`
  (`core/replays/`) with the engine of the replay's rules version (`loadReplayEngine`). Results
  and replays show the same stat rows (`statRows`, `core/game/stat-rows.ts`).

## API

- One module per feature. Request DTOs `*.body.ts` / `*.query.ts` implement the shared type;
  responses `*.response.ts`.
- Schema only via migrations (`npm run migration:generate -w api --
src/database/migrations/<Name>`), snake_case names, entities listed in `ENTITIES`. A test fails
  when the entities and the migrations disagree. Never point local dev at prod.

## Web

- Standalone, `OnPush`, signals, `inject()`, `@if` / `@for`.
- Panda: styles in the class, bound with `[class]`; static style objects, recipe variants up front.
  Tokens only (semantic for colors), no margins, every `@pandacss/eslint-plugin` rule on.
- Folders in `src/app`, mirrored by Storybook's sidebar: `pages/<page>/` (the page, its story
  `Pages/<Page>/Page`, and `features/` and `ui/` only it uses), `features/<name>/` (feature
  components two or more pages use, with `ui/` only that feature uses), `ui/<name>/` (UI
  components two or more feature components or pages use) and `core/` (services, stores, guards
  and helpers, one
  folder per subject). A feature component renders other components, a UI component none. The
  app shell (`app.ts`) is on every page, so what it uses counts as used on two or more pages.
  `scripts/check-structure.mjs` (part of `lint`) says where each one belongs and checks its stories'
  titles, and refuses a raw `<input>`, `<select>` or `<textarea>` outside `ui/` and the admin table
  editors: fields are `<app-form-field>` with `appFieldControl`, `app-checkbox-field` or
  `app-slider-field`. Build from these and the recipes before writing a new component. A page is `pages/<page>/<page>-page.ts` (`StartMenuPage`), a component `<name>/<name>.ts`
  with its `*.stories.ts` next to it.
- Stories never use the network: `storyApp()` (`src/stories/story-app.ts`) logs in and answers
  the API and the socket with sample data (`src/stories/sample-data.ts`). `npm run test -w web`
  renders every story in Chromium (Storybook's Vitest addon); a story that throws fails CI.
- Player settings (controls, handling, audio, bubble colors): rules in `packages/shared/src/settings.ts`,
  state in `SettingsStore`; Settings has a practice board (`<app-practice-board>`: highscore's
  settings without an end, `practiceSettings`) that plays with them as they change and reads keys
  only while focused; saved to `/api/users/me/settings` for users, `localStorage` for guests.
  Profile picture and banner (users only): `/api/users/me/avatar|banner`, files in Vercel Blob.
  Without their own, everyone gets the defaults (`core/profiles/default-images.ts`, files in
  `public/images`); pictures always through `<app-avatar>`.
- Show players' names with `<app-player-name>`: registered players' link to `/u/:username`
  with a preview card on hover (`GET /api/profiles/:username`); guests' are plain text. A picture
  beside a name is part of it (`picture`, `avatarUrl`), so both hover and link alike.
- Audio through `AudioService` (Howler): files in `public/sounds`, listed in `audio/sounds.ts`.
  Every `appButton` plays the hover and click sounds itself (`sound="back"` for the way back);
  everything else you can click (links, tabs, checkboxes, selects, sliders, `<summary>`) gets
  `appMenuSound`, and the wiki's rendered links play them from `WikiPage`. The structure check
  refuses a silent one.
- Every control (`appButton`, checkbox, slider, select, tabs, toggle group, form field) takes
  `disabled` and `pending`, with a story for each. Pending shows the spinner and `aria-busy`; on
  an action it also disables (no second click), on navigation and text fields it doesn't (focus
  stays). Pass `pending` wherever a control waits on the server or a load.
- A game starts once it has loaded: `GameLoader` (Pixi, the boards' font, the sounds) behind
  `<app-game-loading>`, then the boards; a solo game's countdown starts with its first frame. A
  versus match starts on the server's clock, so a room's Ready waits for the loader.
- Leaving a running solo game or versus match asks first (`ActiveGameService`, `leaveGameGuard`;
  closing the tab gets the browser's own dialog). Watching a game or a replay isn't playing.
- The back key (the `back` control, Escape by default) leaves a game and, on every `<app-screen>`,
  goes where its Back link goes (`backKey` where the way back is elsewhere), through `BackKey`
  (`core/navigation/back-key.ts`). Dialogs and key binding take the key first.
- Screens that show boards draw them with `drawBoards` (`core/game/boards.ts`): they say each
  frame which boards, times and events to show and whose sounds to play. `MountedBoards` owns
  their renderers: it creates them once laid out and destroys them, and the loop, with the screen.

## Git & releases

- Conventional Commits (`feat(web): …`), scopes `api web game visuals shared ci deps`. No AI
  co-author lines (`.claude/settings.json` turns off Claude Code's) and no AI as commit author:
  commit as the repo owner, since a squash merge credits every author. CI's Commit authors
  check fails otherwise.
- Branch `<type>/<name>`, PR into `main`, squash merge. Never push to `main`.
- release-please versions everything; never edit versions or `CHANGELOG.md`. The in-game patch
  notes come from it, so `feat` / `fix` summaries are written for players. A release deploys
  the API, then the web app (`docs/deployment.md`).

Before finishing: `lint`, `typecheck`, `test` and `build` pass.
