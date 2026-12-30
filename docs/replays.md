# Replays

Every finished game can be watched again: from a player's profile, from a shared link, or from a
`.bbr` file dropped anywhere on blubb.io or chosen at `/replays/file`. A replay is never a recording of the screen. It is the
game's inputs plus everything the engine reads, played again by the same deterministic engine.

## What is stored

- One `replays` row per game, however many players and rounds: mode, rules version, settings,
  the duration of every round together, by seat the player (`players`: user id and name, null id
  for guests) and the rounds they won (`wins`), and the rounds in order (`rounds`): each with its
  seed, duration, winner and by seat the handling and the board's inputs (`encodeInputs` text),
  and the rainbow meter each board started with when the round before carried some in
  (`rainbows`).
- A room match is one game: its rounds are kept on the server until it ends, then saved together.
  If the host ends it, the finished rounds are kept with no winner (status `ended`); the round
  being played is dropped. A solo game is a match of one round.
- Every registered player's `games` row points at it (`replay_id`, `seat`). Games from before
  replays have none and show "No replay".
- A board's inputs are the player's own inputs plus the garbage sent to them (`boardReplays`,
  `packages/game/src/match.ts`). With those, any board plays on its own with `step`, without the
  rest of the match. A 200-player replay can then play only the boards on screen.
- Guests' games aren't stored, but a guest's board is part of a registered opponent's replay.
- Solo games are stored only when finished (`SOLO_FINISH`): a sprint at its target, a highscore
  run when its time runs out, a survival run when it dies. A finished game's duration is when it
  ended, not its last input: a highscore run lasts its time limit, and a survival run can die when
  a pushed row lands, after it. The browser sends that end with the inputs; the server plays to it
  (at most the time limit, or an hour) and counts its own result. A topped-out sprint or highscore
  run's results screen offers its replay as a download instead; a reset or a run left midway keeps
  nothing.
- Deleting an account renames its seat in shared replays to "Deleted player" and deletes the
  replays no game points to anymore.

Sizes: about 4 characters per input, 5 inputs per second per player. A 3-minute 1v1 is about 4 kB
gzipped; 200 players for 3 minutes about 350 kB.

## The `.bbr` file

- The bytes `BBR`, a format version byte (2), then a gzipped JSON body: `ReplayFile`
  (`packages/shared/src/replays.ts`), the players by seat and the rounds, with each board's inputs
  as `encodeInputs` text.
- Version 1 (1.11.0) held one game, with its seed and duration in the header and a player per
  board. It still opens, as a match of one round.
- Settings added since are filled in when an older file has none (`parseHeader`): burning bubbles
  and the rainbow meter came within rules version 2, and games before them had both off, in that
  version's shape. The aim line's length (`aimLength`) and the landing bubble's share
  (`landingBubble`) are only drawn, and games before them showed the whole landing bubble. Before
  `perfectClearRows`, a perfect clear refilled none.
- The input text: per input the ms since the previous one in base 36, then a letter for its type
  (A–J and L for the player's inputs, K for garbage, followed by its rows in base 36, a capital
  letter for its messiness (none before rules version 4) and a dot, S for an admin's edit,
  followed by its kind in base 36 (`EDIT_KINDS`), each value plus 2 in base 36 with a dot (0 for
  none) and a semicolon).
- `decodeReplayFile` checks everything and refuses files over 5 MB or unpacking to over 100 MB.
  A file is only ever watched, never submitted, so an edited file harms no one but its viewer.
- gzip comes in as a function: `zlib` on the server, `CompressionStream` in the browser.
- The server sends a stored replay as this file, in base64 (`GET /api/games/:id/replay`). The
  results screens build it in the browser, so guests can download their own games too; versus
  clients get every player's inputs with `match:end` (`MatchRecord`).

## Rules versions

- Settings changes never break a replay: each one carries its `GameSettings`, tunables included.
- Mechanics changes raise `GAME_RULES_VERSION`. Before raising it, `npm run game:freeze` copies the
  built engine and renderer to `apps/web/src/replay-engines/v<N>/` and lists it in
  `replay-engines/index.ts`. The replay page loads that version only when someone watches a replay
  played under it (`loadReplayEngine`), about 6 kB gzipped per version.
- The server never plays old replays again: their stats were counted when they were played.
- v2 brought levels, points, a time limit and turning hold off. A replay plays to its `duration`,
  so a run that ends on time ends at the same moment wherever it is watched.

## Watching

- `ReplayPlayer` (`apps/web/src/app/core/replays/`) keeps a `Playback` per shown board:
  keyframes every 50 inputs, so seeking plays at most 50 inputs and then advances.
- Exit and the back key go back to the page the replay was opened from; a file, a link from
  elsewhere or one that went through `/welcome` goes to the main menu.
- One file per match, the same for every player (`replayFileName` names them all). Whose side is
  watched isn't in it: a stored replay opens on the side of the game's player, a file on the side
  of the signed-in player if they played in it (else seat 0), and `?seat=` (from 0) overrides both.
  Clicking a board watches that player: the stats, the graph, the stops, the sounds and the rounds'
  Won / Lost follow, and the URL keeps it; the boards stay in seat order, with the score between
  the names.
- The stops for ← / → are the watched board's shots and garbage landings.
- A match lists its rounds on the left, and the arced buttons (Shift+P / Shift+N) step between
  them. Each round plays on its own seek bar; at a round's end the score shows for 2 s and the next
  one plays, unless autoplay is off (the toggle on the right, remembered in `localStorage`). `?round=` (from 1), `?seat=` and `?t=` (seconds
  into that round) open a shared link there.
- The stats at any moment come from the board's state plus the shot counts the playback noted
  after each shot (`statsAt`), the same numbers the results screen shows.
- The seek bar's graph (`rateGraph`, `rateAt`): at each sample, the shots within ±window, each
  weighted by (1 − d²)² for d its distance in windows, over the weight a steady rate would get in
  that window clipped to the game. The weights fall off smoothly, so the curve has no steps, and a
  steady rate reads as itself; averaged over the game it comes out at shots ÷ duration. Averaging
  per-shot rates (1 ÷ time between shots) instead always reads higher. It's drawn as a monotone
  cubic, which never overshoots a peak or dips below zero.

## Open questions

Ideas that touch replays but wait for the features they belong to.

- **Big lobbies.** The format already plays only the boards on screen. The page still needs a
  layout: the watched board large, the others as a grid of small boards. The profile list would
  show a placement ("1st of 200") instead of opponents' names.
- **Ranked.** Whether a ranked set needs more than a room match's rounds (a season, a rating
  change), and whether ranked replays are public to everyone, not only signed-in players.
- **Live and replay.** Joining a running match late, or scrubbing back while watching live, would
  make live watching a replay that keeps growing. Today they are separate (`MatchWatch`,
  `SoloWatcher` and `ReplayPlayer`).
- **Storage.** Every replay is kept forever. There's no rule yet for when one may go (age,
  unviewed, guests' opponents), nor for how much a player may keep.
- **Visual changes.** A frozen engine keeps the renderer of its time, so old replays look as they
  did. Whether a new look should apply to old replays is undecided.
- **Link previews.** Shared links show the site's generic card. A preview per replay (player,
  mode, result, time) needs pages rendered on the server.
- **Stat tuning.** The ±1.5 s smoothing is a guess nobody has tested against real play. The curve
  still reads a little high at the game's ends, where the window is clipped. Bubbles cleared per
  second, now a graph reading, could become a stat on the results screen too.
