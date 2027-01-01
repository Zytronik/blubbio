# AGENTS.md

Rules for AI agents. Anything not here: read the code. Each section names the code to start from.

## Project

blubb.io, a multiplayer bubble-shooter. English UI. Turborepo, npm workspaces, Node 26.

- `apps/api`: NestJS 12, REST under `/api` (Swagger at `/api`), socket.io, TypeORM + Postgres
  (Neon), Vercel Blob. Compiled with Bun into a Docker container on DigitalOcean.
- `apps/web`: Angular 22 zoneless, NgRx SignalStore, Panda CSS, on Vercel. The dev server proxies
  `/api` and `/socket.io` to :3000; in production the API is `environment.apiUrl`.
- `apps/desktop`: an Electron window on https://blubb.io, no copy of the game (`docs/deployment.md`).
- `packages/game`: the game's rules, the engine both apps run. `packages/visuals`: draws it with
  Pixi; colors come in from the app. `packages/shared`: everything else both apps share. The
  packages are plain TypeScript, no framework imports.

Game design, its history and open ideas: `docs/game-design.md`. Read it before gameplay work.
What each app's code can't say: `docs/api.md`, `docs/web.md`, `docs/visuals.md`.

## Commands

Root: `npm run dev` (migrates first), `build`, `typecheck`, `test`, `lint`, `lint:fix`, `format`,
`storybook`. Browser tests need `npx playwright install` once. npm only; never edit
`package-lock.json` by hand. API config: `apps/api/.env` (see `.env.example`); never commit secrets.

## Code

- Explicit return types; no `any` (use `unknown` and narrow). Prettier-formatted.
- Our lint rules (`tools/lint/blubbio.mjs`, oxlint `jsPlugins`) enforce most conventions: a
  deterministic `packages/game`, framework-free packages, web layers (`core/` < `ui/` <
  `features/` < `pages/`), timers, sockets, storage, pending states, parsers, comments. Their
  messages say what to do instead. When an agent needs correcting, prefer a rule there over a line
  here. A rule that never fits a package is off in its `.oxlintrc.json`.
- No comments, except in the API's migrations. What a comment would say goes in a name, a type
  (`Ms`, `Percent`, `Tenths`, `IsoTime`, `BySeat`, `PerformanceTime`), a test, or `docs/`.
- Everything crossing the network has a shared type in `packages/shared` (game data in
  `packages/game`); change it first. Data from outside is parsed into its type with `parserFrom`
  (`Parsed<T>`), never checked and then cast.
- No dead code or unused exports. Logic used twice becomes one helper (rules in `packages/shared`,
  API helpers in `common/`, web helpers in `core/`). Prefer the simplest code that reads well.
- A bug fix comes with a test that fails without the fix: Vitest in `packages/*` or the API, a
  story with a `play` check in the web app. Undo the fix once and watch it fail. CI refuses a
  `fix` PR that changes no test, unless it has the `no regression test` label and says why.
- Keep Swagger and Storybook current: each route documents its error responses (`@Api…Response`),
  every web component has one story per state, and `src/stories/*.mdx` list the current tokens.

## Game

- The rules in `packages/game` are plain data and pure functions. Time only comes in as an
  argument, in whole ms of game time. `step` never changes the state it gets.
- Deterministic on every JS engine: no `Math.random`, clocks, `Math.sin` / `Math.cos` or other
  functions engines may round differently. The tests run in Node, Chromium, Firefox and WebKit.
- Tunables live in `GameSettings` as data, never in code: every replay carries its settings.
  What each does: `docs/game-settings.md`. `levels` change a game as it goes; a player's options
  (`SoloOptions`, none offered today) only ever become settings (`applyOptions`).
- Each mode plays its latest `mode_settings` row (in a `seasons` row; `GameSettingsService`);
  versus' are ranked's, which rooms play as `standard`. A setting's `SettingField.scope` is
  `global`, `mode`, `lobby` (a room's host changes it) or `fixed`; admins edit them at
  `/admin/settings` (`gameSettingsError`). Games name their row (`settingsId`).
- Raise `GAME_RULES_VERSION` when the same inputs could play out differently (the snapshot test
  fails then). Run `npm run game:freeze` first, so old replays stay watchable (`docs/replays.md`).

## Wiki

- `wiki/*.md` is the players' wiki at `/wiki` (open to everyone), listed in
  `core/wiki/wiki-pages.ts`. A page: `# Title`, a first paragraph that is its short form, the
  rest, then `## Game design`: Simon's own notes, never rewritten as rules. Links are
  `page.md#heading`, or `#heading` on the same page.
- `wiki/glossary.md` has one entry per game setting naming its key (`` `bagSize` ``); the shared
  wiki test checks that and every link.
- A value admins tune is never typed into a page: `{mode.key}` shows the live setting
  (`fillWiki`, `WikiSettingsStore`; `GET /api/game-settings/:mode` needs no session).
- The wiki is for players: admin pages and tools stay out (the test refuses them).
  `<app-wiki-hint>` is the **?** for a setting's glossary entry.

## Accounts

- Roles `guest`, `user`, `admin` (`users.role`). Every screen but `/welcome`, `/reset-password`,
  `/patch-notes`, `/download`, `/app-passkey` and `/wiki` needs a session. "Has an account" is
  `isRegistered()`, never `role === 'user'`.
- Users: 15-min access JWT in memory, rotating refresh token in the httpOnly cookie
  `blubbio_refresh`. Guests: 12-h JWT in `sessionStorage`, nothing stored server-side.
- Usernames unique regardless of case, not starting with `Guest-`. Email optional, unverified.
  No mail server: `npm run user:reset-link -w api -- <name or email>` makes a reset link.
- Passkeys (`@simplewebauthn`) sign in like a password (`AuthService.signIn`, same ban check).
  Their site is `WEB_URL`'s host, so not preview URLs. The challenge travels in a signed token, so
  the API keeps no state. A password stays required.
- Guards: `@SignedIn()`, `@UsersOnly()`, `@AdminOnly()`, each with its Swagger responses;
  `@CurrentUser()`. Web: `sessionGuard`, `adminGuard`, `restoresSession` (session optional).

## Admin

- `/admin` (`adminGuard`): the modes with what's running, a page per mode (`/admin/<mode>`,
  `/admin/ranked`), `/admin/rooms` (every room, private and ranked too), `/admin/settings` and
  `/admin/users` (search, promote/demote, ban, delete with their games, reset link; never
  oneself). Pages reload every few seconds (`liveResource`). The levels editor can write the table
  from curves (`levelsFromCurves`); only the table is saved.
- API under `/api/admin` (`@AdminOnly()`): `rooms`, `games`, `messages`, `game-settings` (`PUT /:mode`,
  `PUT /global`), `users` (`/:id/role|ban|reset-link`). A ban (`users.banned_at`) blocks login and
  refresh and ends refresh tokens; role changes and bans reach a session at its next refresh.
- Admins watch solo games (`/admin/<mode>/:playerId`) and room matches (`/admin/rooms/:roomId`)
  live; protocol in `packages/shared/src/watch.ts`, who may watch is `canWatch()`. A solo game
  streams itself (`solo:*`, `RunningGamesService`, `SoloWatcher`); a match's watchers get
  `watched:*` events (`MatchWatch`). A new solo mode streams the same way and gets its admin page.
- Devtools: the admin-only `devtools` control (F2; `ADMIN_ACTIONS`) opens `/admin/devtools` in its
  own window. Tabs where an admin watches or plays share their games over a `BroadcastChannel`
  (`DevtoolsLink.share`) and send edits back.
- An edit (`GameEdit`, `packages/game/src/edit.ts`) is an input like any other, so replays and
  clients play it alike: `watch:edit` reaches the player's browser in a solo game (`solo:edit`)
  or the referee in a match (`acceptEdit`). An edited solo game counts for no leaderboard or news;
  an edited ranked match moves no rating (`MatchService.edited`).

## Channel and roadmap

- `/channel`: stats (`GET /api/channel/stats`), news (`news` rows, a new best in the global top
  `NEWS_RANK`), player search and friends. Types: `packages/shared/src/social.ts`.
- Friends ask and accept (`friendships`, one row per pair, `accepted_at` null while asked); users
  only (`/api/friends`, `FriendsStore`). What they do is `PlayerActivity` (`PresenceService`), solo
  games watchable at `/watch/:playerId`. `NoticeAlerts` toasts `friend:*` after the player's game.
- `/notifications`: `friendships`' dates; unread by `users.notices_read_at`. `messages`: kept, not shown.
- `/roadmap` (`packages/shared/src/roadmap.ts`): one `FeatureStatus` puts a request on the
  roadmap or in the list. Users post and vote (one per player); admins set the status and delete.

## Rooms

- Rooms over socket.io (`RoomsGateway`), in memory: one API instance. Events typed in
  `packages/shared/src/rooms.ts`; handlers answer through the ack with a `RoomResult`. Sockets log
  in with the access token (`auth.token`).
- One room per player; a player's tabs act as one; a dropped connection keeps its seat for 15 s
  (`RoomPlayer.reconnectBy`, `<app-reconnect-notice>`). The host edits settings, kicks between
  games (for good), hands over, starts and ends games; the next player inherits it. Admins in a
  room may too (`canManageRoom`).
- The host picks the game (`Room.game`): `standard` versus from ranked's settings, or a race of a
  solo mode (`LOBBY_MODES`), changing any setting but the fixed ones (`roomGameError`). A race
  sends no garbage (`roundSettings`); the first board to win, or the last standing, wins.
- Up to 8 players (`ROOM_LIMITS`); 2 seats play, the rest watch (`MatchWatch`). Players take a
  seat (`room:play`) and get ready (`room:ready`); the host starts once all seats are ready
  (`canStartGame`). Every board plays with its owner's aim handling (`RoomPlayer.handling`).
- A match is rounds until someone wins `settings.firstTo`. The room keeps `series`; the next round
  starts after `ROUND_PAUSE_MS`. `afterRound` / `afterLeaving` decide what happens to the series
  (leaving loses it); the gateway only acts on it. `MatchService` records the match as one
  `versus` game; if the host ends it, the finished rounds are kept with no winner.
- Web: `SocketService` holds the connection, `RoomsStore` the listing and the player's room.

## Ranked

- Rules in `packages/shared/src/ranked.ts` and `glicko.ts`: Glicko-2 (`rate`, `idle`), v1's 16
  ranks by share of players (`RANKS`, `ladderOf`, `FIXED_LADDER` until `MIN_LADDER_PLAYERS`),
  unranked from `UNRANKED_DEVIATION`, matchmaking (`pairQueue`). Design: `docs/ranked.md`.
- API: `RankedService` (`ranked_ratings`, ladder in memory, `/api/ranked/me|games|leaderboard`).
  `MatchmakingService` (rooms module, in memory) pairs `ranked:join` players every second, skips
  offline ones and drops them after the reconnect grace. A pair gets a ranked room
  (`Room.ranked`: nobody manages, joins or changes seats; first to `RANKED_FIRST_TO`; its season in
  `Room.season`), `ranked:found`, and its first round after `VS_SCREEN_MS`. Leaving loses. At the
  end `settle` moves both ratings (`games.rating_change`) and sends `ranked:result`.
- Changing matchmaking, rooms or their gateway handlers: run the `verify-ranked-rooms` skill.
- Web: `RankedStore` keeps the queue anywhere; solo play continues while waiting, a found match
  stops it and opens `/multi/ranked`. `<app-ranked-queue>`, `<app-rank-badge>`,
  `<app-ranked-standing>`.

## Matches

- Model and tuning: `docs/multiplayer.md`. Only `PlayerInput`s and their time cross the network;
  every client and the server play all boards as one match (`packages/game/src/match.ts`; events
  in `packages/shared/src/match.ts`).
- Server: `MatchService` runs a `Referee` per room: times inputs within each player's grace, every
  `MATCH_TICK_MS` plays what can no longer change and sends a hash. Later rounds carry each board's
  rainbow meter over (`nextRoundRainbow`).
- Web (`core/rooms/`): a `MatchPlayback` (`MatchSession` or `MatchWatch`) on `VersusView`;
  `MatchClient` rolls back late inputs. `INPUT_GRACE_MS.max` plus lag stays below every versus
  level's `garbageDelay` (`MIN_VERSUS_GARBAGE_DELAY_MS`).

## Games and stats

- `summarizeReplay` counts the stats. `POST /api/games` (users only) replays the game with the
  mode's own settings and stores its own count, never the browser's.
- Only finished solo games are saved (`SOLO_FINISH`); each new mode decides what finished means.
  Others are only offered as a download. A submission carries its end (`duration`). A player's
  `SoloOptions` (`chosenOptionsError`) become settings; `games.head_start_ms` keeps the choice.
- `games`: one row per finished game, stats as jsonb. `solo_bests`: one row per player and season,
  indexed by `result` (`soloResult`, `SOLO_RANKING`). Solo pages share `SoloRun`,
  `<app-game-view>`, `<app-solo-results>`, `<app-top-runs>`.
- Leaderboards: Me (guests: `localStorage`), National, Global, per season
  (`/api/solo/:mode/seasons|leaderboard|mine`, `?season=`). Saving
  settings keeps the season. Only registered players' games reach the database. Country comes from
  the IP (`CountryLookup`, `do-connecting-ip`).

## Replays

- Format, storage, freezing: `docs/replays.md`. One `replays` row per game, shared by its `games`
  rows (`replay_id`, `seat`), with each board's inputs and the garbage sent to it. Every replay is
  kept; every session can watch. A replay is a whole match (`ReplayFile.rounds`); a solo game is
  one round.
- `.bbr` files (`packages/shared/src/replays.ts`) are only ever watched, never submitted.
- Web: `/replays/:gameId`, `/replays/file`; `ReplayPlayer` loads the engine of the replay's rules
  version (`loadReplayEngine`). Results and replays share `statRows`.

## API

- One module per feature. Request DTOs `*.body.ts` / `*.query.ts` implement the shared type;
  responses `*.response.ts`.
- Schema only via migrations (`npm run migration:generate -w api --
src/database/migrations/<Name>`, then list it in `ALL_MIGRATIONS`), snake_case names, entities in
  `ENTITIES`. A test fails when the entities and migrations disagree. Never point local dev at prod.

## Web

- Standalone, `OnPush`, signals, `inject()`, `@if` / `@for`. Panda: styles in the class, bound with
  `[class]`; static style objects, recipe variants up front. Semantic color tokens only, no margins.
- Pages move one by one to the galaxy look (`data-galaxy`; so far up to `/rooms/:id`, `/multi/ranked`, `/u/:username`, `/notifications`, `/download`): `docs/web.md`.
- Folders in `src/app`, mirrored by Storybook's sidebar: `pages/<page>/` (the page and what only it
  uses), `features/<name>/` (used by two or more pages), `ui/<name>/` (used by two or more
  features or pages; renders no other component), `core/` (services, stores, guards, helpers).
  What the app shell uses counts as shared. `scripts/check-structure.mjs` (in `lint`) checks where
  each belongs, story titles, and refuses raw `<input>`, `<select>`, `<textarea>` outside `ui/`:
  use `<app-form-field>` with `appFieldControl`, `app-checkbox-field`, `app-slider-field`. Build
  from existing components and recipes first. Files: `pages/<page>/<page>-page.ts`,
  `<name>/<name>.ts` with its `*.stories.ts`.
- Stories never use the network: `storyApp()` answers the API and socket with
  `src/stories/sample-*.ts`. `npm run test -w web` renders every story in Chromium; one that
  throws fails CI.
- Player settings: rules in `packages/shared/src/settings.ts`, state in `SettingsStore`, saved to
  `/api/users/me/settings` (guests: `localStorage`); Settings has `<app-practice-board>`. Profile
  pictures and banners: `/api/users/me/avatar|banner` in Vercel Blob, defaults in
  `core/profiles/default-images.ts`, always through `<app-avatar>`. Names through
  `<app-player-name>` (a click opens `<app-profile-preview>` through `OpenProfile`, not in a game).
- Audio through `AudioService` (files listed in `audio/sounds.ts`). `appButton` plays its own
  sounds (`sound="back"` for the way back); everything else clickable gets `appMenuSound`. The
  structure check refuses a silent one. A toast with `high` priority also alerts players away.
- Every control takes `disabled` and `pending`, with a story for each. Pending shows the spinner
  and `aria-busy`; on an action it also disables, on navigation and text fields it doesn't. Pass
  `pending` wherever a control waits on the server or a load.
- The loading screen (`index.html`) stays until the first page is ready
  (`showFirstPageOnceLoaded`); games wait for `GameLoader`. Leaving a running game asks first
  (`ActiveGameService`, `leaveGameGuard`); watching isn't playing. The `back` control (Escape) does
  what the Back link or a menu's `back` entry does (`BackKey`); dialogs and key binding go first.
- Boards are drawn with `drawBoards` (`core/game/boards.ts`); `MountedBoards` owns the renderers
  and the loop and destroys them with the screen.

## Git & releases

- Conventional Commits (`feat(web): …`), scopes `api web desktop game visuals shared ci deps`. No AI
  co-author lines and no AI as commit author: commit as the repo owner (CI checks it).
- Branch `<type>/<name>`, PR into `main`, squash merge. Never push to `main`.
- release-please versions everything; never edit versions or `CHANGELOG.md`. Patch notes come from
  it, so `feat` / `fix` summaries are written for players. A release deploys the API, then the web
  app (`docs/deployment.md`).

Before finishing: `lint`, `typecheck`, `test` and `build` pass.
