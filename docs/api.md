# The API

What the code in `apps/api` can't say for itself. Features are described in AGENTS.md.

## Running it

- **In production** the API is one program: `bun compile` turns the build into machine code
  (`apps/api/Dockerfile`). It only holds the files the build finds, so nothing may be looked up in a
  folder at run time: import it, or add an `--asset`. Locally and in the tests it runs on Node.
- **Migrations** run before the app starts: `start.ts` in the container, and `npm run dev` locally.
  The app never runs them itself (`migrationsRun: false`). The TypeORM CLI
  (`npm run migration:*`) starts from `database/data-source.ts`, outside Nest, and loads `.env`
  itself. Every migration is listed in `database/all-migrations.ts`; a test fails for one that isn't.
- **The database URL:** migrations use `DATABASE_URL_UNPOOLED`, because pgbouncer (Neon's pooled
  URL) doesn't support everything they do. The code reads it with `||`, not `??`, because
  `.env.example` leaves it empty.
- **Listening:** on every interface (`0.0.0.0`), as the DigitalOcean container needs. Every route
  is under `/api`, so the bare domain redirects to the API docs instead of answering 404.
- **Request size:** JSON bodies may be up to 1 MB, not Express's 100 kB, because a submitted game
  carries every input.
- **The refresh cookie** is `SameSite=Lax`. That works because blubb.io and api.blubb.io are the
  same site, and locally the dev server proxies.
- **The client's IP** comes from `do-connecting-ip`: DigitalOcean's load balancer sets it and drops
  one sent by the browser. `x-forwarded-for` can't be trusted, because the browser can make up
  its first entry. Local and private networks have no country (the dev machine, the container's
  own network), and no login limit. A lookup that fails or is too slow gives none.
- **Failed logins:** after 10 from one network, `LoginLimit` answers 429 until the current 10-minute
  window ends. All networks share that window, so their counts are forgotten together. An IPv6
  network is the first 64 bits, because one home gets that many addresses. It counts per network
  and not per account, so nobody can lock another player out.
- **In memory, one instance:** rooms, matches, the ranked queue, presence, running solo games,
  failed logins, the current game settings (with every version asked for since the start, because
  a game may finish after a change) and the ranked ladder. The ladder only changes with a ranked
  result, or as players drop out of it over the days. `serverTime()` is monotonic, unlike the
  wall clock: clients only need their offset to it.

## Data

- **Users:** email is optional, and Postgres allows any number of NULLs in a unique index.
  `country` is an ISO 3166-1 alpha-2 code from the IP at registration, filled in at login for
  accounts that have none. `last_online_at` is written when a player connects and when their last
  tab closes, so a restart, which drops sockets without a goodbye, still leaves a recent time. Deleting a user deletes their games, bests and tokens
  (`ON DELETE CASCADE`). Before that, their name leaves the replays they shared with others, and
  afterwards the replays no game points to go too.
- **Stored tokens** (refresh and reset) have UUID ids. A token whose id isn't a UUID isn't one of
  ours, and is refused before Postgres sees it, because Postgres would fail on it instead of
  finding nothing.
- **Bans and role changes** reach an open session with its next refresh, at most 15 minutes
  later. A ban ends the refresh tokens at once.
- **games:** `replay_id` is null for games from before replays were kept. `settings_id` is the
  settings version of a solo game or a ranked match, and null for other versus matches, whose settings the
  host may have changed. `seat` is the player's seat in the replay.
  `rating_change` is set for ranked matches only. A match is one game per registered player, all
  sharing one replay, saved in one transaction so a replay never exists without its games.
- **replays:** one per played match, every round. `players`, `handlings`, `inputs`, `rainbows`
  and `wins` are by seat. The players are kept apart from the inputs, so lists can read the
  players without loading the inputs. Seeds are unsigned 32-bit, which JSON numbers hold.
  A player's `userId` is null for guests and deleted players.
- **mode_settings:** what one mode plays, as an admin saved it. The latest row per mode is
  played, and a new row is written only when the settings change. `season_id` is the season it
  belongs to: a new row keeps the current one. `saved_by` is null for the first rows, which a migration wrote, and once the admin's
  account is gone.
- **seasons:** a mode's leaderboard seasons, the latest the current one. Every mode starts in
  its Alpha Stage, which settings changes keep, so leaderboards don't empty while the game is
  tuned. A new season is a new row, with nothing in the app to make one yet.
- **solo_bests:** a player's best per season. `result` is as `soloResult` counts it: ms for a
  sprint, points for a highscore, the time reached in survival. The player's `country` is copied
  in, so the national leaderboard reads one index like the global one. The best is written in one
  statement, so two runs finishing at once can't replace a better result. A rank is 1 plus the
  bests ahead: better, or as good but earlier.
- **news:** written when a new best reaches the top of a global leaderboard.
- **ranked_ratings:** one row per player from their first ranked match. The deviation is stored as
  of `last_played_at` and grows by one rating period per whole day away (`idle`).
  `first_ranked_at` is null until the player first gets a rank of their own. A player plays one
  ranked match at a time, so nothing changes their row between `settle`'s read and its save.
- **friendships:** one row per pair, a request until the other side accepts (`accepted_at`).

## Game settings

- `GameSettingsService` loads every mode's latest `mode_settings` row at start and keeps them in
  memory; games and the admin page read that, never the table. So settings only change through
  the API (`PUT /api/admin/game-settings/…`): a row written to the database by hand stays
  unseen until the API restarts, and the admin page, still showing the old version, saves it
  back over.
- A save names the versions it was edited from (`basedOn`). It's refused (409) once one of them
  isn't current any more, so two admins, or two tabs, can't silently undo each other's changes.
  The Global tab writes into every mode, so it names them all.

## MCP

`POST /api/mcp` is a read-only [Model Context Protocol](https://modelcontextprotocol.io)
server, so Claude can answer questions about the game through the same services the app uses,
not through the database. It speaks the protocol's tools part (`initialize`, `ping`,
`tools/list`, `tools/call`) as plain JSON-RPC over POST, with no event stream (`GET` answers 405)
and no state between requests. The tools are one table (`mcp/mcp.tools.ts`): each parses its
arguments and calls an existing service. A tool's own logic goes into `packages/shared` or
`packages/game`, where the app can use it too.

It's off unless `MCP_TOKEN` is set (404), and every request needs `Authorization: Bearer
<MCP_TOKEN>` (401). A request from a web page whose `Origin` isn't in `CORS_ORIGINS` gets 403,
as the protocol asks against DNS rebinding; Claude and other servers send no `Origin`. The
server's icons are the web app's `favicon.svg` and `icon-128.png`, at `WEB_URL`. Generate the
token with `openssl rand -base64 48`, set it per environment, and change it to cut every client
off. Connecting from Claude Code:
`claude mcp add --transport http blubbio-dev <api>/api/mcp --header "Authorization: Bearer <token>"`.
To browse and try the tools without Claude: `npx @modelcontextprotocol/inspector`.

The tools' `season` is a settings version (`mode_settings` row), as it was before leaderboard
seasons became rows of their own; `solo_leaderboard` and `player` show the leaderboard season it
belongs to.

- `list_settings`: the season every mode plays now, as the server has it loaded.
- `get_settings`: a mode's full settings, by season id or what it plays now.
- `compare_settings`: what changed between two seasons, by the admin page's labels.
- `list_seasons`: a mode's seasons with how many games and players each had.
- `get_game`: a recorded game's rounds, players, winners and each board's stats.
- `ranked_ladder`: the top of the ranked leaderboard, players per rank and the unranked.
- `solo_leaderboard`: a solo mode's global leaderboard, this season or another.
- `live_overview`: who is online and what each is doing, the rooms and the running solo games.
- `season_stats`: how a season played: games, players, wins, and the spread (10th percentile,
  median, 90th percentile) of each board's duration, score, shots per second, clears, best combo
  and attack. With `compare_settings` it shows what a settings change did.
- `player`: a registered player's public profile and ranked standing, their best in each solo
  mode's current season, their latest games and ranked matches. Banned players aren't found.
- `activity`: games, players, time played and registrations per day (UTC), up to 90 days.
- `feature_requests`: the roadmap page's requests by votes, all or of one status.
- `ranked_matches`: the latest ranked matches, both players' results and rating changes, all or
  one player's.
- `news`: the channel's latest results that reached a solo mode's global top.

The MCP test checks that this list matches the tools.

## Library gotchas

- socket.io: `to([])` reaches everyone, not no one. Check for an empty list first.
- TypeORM: `where: []` finds every row, not none. With a join and a limit, TypeORM pages by every
  primary column, so select them all.
- Search uses `ILIKE`: `containing` escapes `%` and `_`, which are meant literally in a search.

## Tests

- The database tests need Postgres. CI has one; locally they run only when `TEST_DATABASE_URL` is
  set, and only on a database named for tests, because they empty it between tests.
- One test database, so test files take turns (`fileParallelism: false`). SWC compiles the tests,
  because Nest needs decorators with their type metadata.
- Emptying the database keeps the migrations' game settings. A match the last test left can still
  be saving itself and deadlock with the emptying: Postgres ends one of the two, and emptying
  again is enough.
- Rooms and games live in memory, and a dropped socket keeps its seat a while. So each test's
  sockets leave everything before they close, and the clock's answer shows the server got that far.
- Uploads go to a fake Blob storage in memory.
- Once the migrations have run, the schema builder is asked for the SQL `migration:generate` would
  write, by the same call the generator makes. None means the entities and the migrations agree, so
  drift is the entities' and never the tool's.
