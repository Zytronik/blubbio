# Game design

Why blubb.io exists, the rules it holds to, what the earlier versions taught us and the ideas we
never got to try. Written by Simon (game design and gameplay).

## Origin

Omar and I play a lot of competitive Tetris, mostly tetr.io against each other. What makes it
great:

- Speed is uncapped. No spawn delay or clear animations: if you can think and press fast enough,
  you play that fast.
- Modern rules make it fast and fair: SRS, hold, preview, DAS and ARR, 7-bag RNG.
- Players interact by clearing lines and sending garbage. Seasons rebalance it (for example, all
  spins sending garbage, not just T-spins).
- It comes with leaderboards, custom rooms, profiles and Elo-style matchmaking, all in a polished
  web experience.

When choosing our bachelor project we spent a day in a game museum and played Puzzle Bobble. Its
1v1 mode hooked us right away, and the game felt full of untapped potential. Its version of
garbage felt very random, and so did the bubble queue, and it has no hold. blubb.io is our attempt
at a modern competitive bubble shooter in the spirit of tetr.io.

Roles: Omar did infrastructure (web layout, lobbies, leaderboards, Glicko matchmaking); I did
game design and implementation (gameplay, multiplayer, spectating).

## Rules we hold to

- **Competitive integrity.** All players in a match share one seed. Every bubble color and every
  garbage decision comes from it, with a custom RNG (JS `Math.random` can't be seeded, and its
  distribution looked biased to us). Gameplay has no other randomness.
- **Uncapped speed.** No artificial delays; the player's hands are the limit.
- **Modern conveniences.** Hold, a queue preview, bag-based colors, adjustable aim speed with an
  aim toggle: a second speed while it's held, slower or faster.

## What the earlier versions taught us

### v1 (`archive/v1-live`)

Motto: make it work first, make it pretty later. We were very fast at first, one feature after
another, then hit a wall of performance and code debt.

- We wanted a graphics library but couldn't untangle the code: three separate game-instance
  objects for the same thing (player, enemy, spectating).
- Shooting moved the bubble in many small steps and checked collision in a loop: easy, but slow.
- The netcode was bad. Holding the aim button sent every 0.1° step for the other player to render,
  causing desyncs and delays of up to minutes on bad connections. I built protection against packet
  loss and reordering, but TCP already handles that, even at a simulated 90 % packet loss.

### v2 (`archive/v2-remake`)

We started from scratch for these reasons. After university, progress slowed and we paused to
follow personal goals.

- The new game data structure would have made online play much faster and more structured:
  send discrete actions, not every aim step.
- Hit detection is calculated directly instead of in a loop, which gave back a lot of performance.
- Garbage generation became far more sophisticated. tetr.io varies garbage between clean (holes
  lined up) and messy or "cheese" (holes all over); the messiness levels are our equivalent. I'm
  not sure they succeeded.
- The animation framework was refactored several times in pursuit of polish.
- I realised I dislike OOP. We drifted towards data-oriented code without knowing the term; it was
  not fully there, old habits die hard.

Bugs found while porting it to the current engine, all fixed there:

- Snapping to the nearest empty spot took the last free neighbor it checked, not the nearest.
- Garbage could form three of a color across rows.
- The aim toggle flipped speed on press and on release, so a lost key release left it swapped.
- Aim limits were hard-coded to 12° and 168°, the angle was rounded to 0.1° and it turned by frame
  time, so it depended slightly on the frame rate.
- The aim preview and the real shot were two copies of the same code and could disagree.

### v3 (this repo)

- Online play finishes v2's idea: only inputs and their time are sent, and every client and the
  server play both boards from them. There is no garbage or win message to fake or lose.
- A late input is slotted in at its own time and the match replayed from there (rollback).
  Garbage waits before it lands, which hides the replay. Details in `docs/multiplayer.md`.
- The server checks every match by playing each input once, about 14 ms of CPU for a 3-minute
  1v1. v1's server lagged with four matches.

## Deliberate choices

Things that may look like bugs or loose ends but are meant that way.

- **You can play on "Go!".** Input counts the moment "Go!" appears, not after it fades.
- **Clutch clears save you.** A shot that lands in the death rows only kills when it clears
  nothing. Clearing anything there, however big, keeps you alive.
- **Rules and mode settings are separate.** Board size, colors, aim limits, flight hitbox, death
  rows, clear size and bag size are the game's rules, the same in every mode. Only a custom lobby
  might change them one day. Everything else belongs to a mode.
- **Sprint is played alone.** Garbage kills as soon as it pushes a bubble into the death rows: no
  opponent surprises you, only digging too deep without clearing elsewhere. The garbage delay is
  short on purpose; waiting seconds for a refill was annoying. Still being tuned.
- **Refill keeps the flow going.** Once a top row has a gap, refill fills every row from there
  down, not just the missing ones. With a bag of 10, a single leftover bubble could otherwise take
  almost two bags to clear. Refill is a sprint setting; versus leaves it at 0. Refilling only the
  missing rows could become its own setting.
- **Lag costs the laggy player.** An input that reaches the server later than the player's input
  grace counts later; their opponent's game is never held back or changed by it.
- **The attack table is unfinished.** It's v1's, where a 5+ clear can send less than a clear of 4.
  For v2 we had a new table in mind: less combo scaling, plus burning bubbles and the rainbow meter
  (which did scale with combo). Revisit with multiplayer.
- **Floating bubbles** can stay, drop, or drop and count toward the sprint goal. v1 and v2 only had
  stay or drop as a setting.
- **Clear size is a setting** though a bubble shooter clears in threes: it was hard-coded before,
  and a setting leaves room to experiment.
- **v1's garbage is kept** as a messiness level, `v1`, to compare against the newer ones. It can
  make three of a color.

## Open problems

- **It devolves into matching 3.** The loop offers little strategy. There are no chain reactions
  and no leftover shapes to build around, as in Tetris or Puyo, so something is missing.
- **Sprint luck.** Depending on the seed, a sprint can be finished in 10 seconds or less: through
  luck, not fast play.
- **Ranked sets and big lobbies in replays.** A room match is one replay with all its rounds; how
  a ranked set, a free-for-all of 200 and live watching show up there is still open
  ([replays](replays.md#open-questions)).

## Next

Proposals, each decided in its own plan before it's built; highscore's and survival's prototypes
are playable to compare. The engine already has the levers they
need: levels by time or by bubbles cleared, rows pushed on a timer, fading aim guides, points and
mods ([game settings](game-settings.md)).

### Highscore

Two minutes, as many points as possible. Five prototypes are playable side by side at
`/solo/highscore`, each with its own leaderboard, to find out which one is fun:

- **Steady:** fixed points, no ramp.
- **Rising:** like tetr.io's blitz, the level goes up with bubbles cleared: messier rows, shorter
  delays, then rows pushed on a timer, and more points per clear.
- **Timed:** messiness steps up every 30 s.
- **Fading:** Timed, while the aim line and the landing bubble fade out until 1:30.
- **Mods:** Steady, with osu-style mods, each a constant score multiplier.

Only runs that last the full two minutes are saved, with their replay, as in sprint. More ideas:
**sudden death** (a shot that clears nothing costs a row, ×1.3 as a mod), an **accuracy
multiplier** (shots that clear nothing lower it, clears raise it back: clean play over spam) and a
**daily seed** (everyone plays the same seed that day, on its own small leaderboard).

### Survival

Two rows at the start, no refill, and garbage only from the level timer: `pushEvery` is the
speed, `pushRows` the amount and `messiness` the mess. It ends by dying and ranks by time survived.
Two prototypes are playable side by side at `/solo/survival`, each with its own leaderboard:

- **Classic:** everyone starts at 0:00.
- **Head start:** pick 0:00, 1:00, 2:00 or 3:00 on the curve and rank by the curve time you died
  at, so experts skip the slow minute.

Every run that ends by dying is saved, with its replay, as in the other modes.

- **Pressure grows geometrically.** Practice follows a power law and clear rates span about 6×
  (0.5–3 shots/s), so both ends need a fair run. First template: a row every 8 s, ×0.85 every 30 s,
  down to 1 s; 2 rows per push from 3:00, 3 from 5:00; messiness clean, then regular (1:00), bad
  (2:00) and worst (3:00). Expected: newcomers about 1 min, good players 3–4, the best 6+.
- **Levels from curves.** The admin page generates the level table from a start, an end, the time
  to get there and a shape (linear, slow start, fast start) per lever, sampled every few seconds.
  The engine stays on whole-number levels.
- **Newcomers and experts.** Head start is one answer. Still open: **breathing**, rows coming
  faster while the board is shallow and slower when it's deep, the same rule for everyone.

### Attack table v2

Clear size is the main source of attack; combo adds a little, capped.

- **By clear size:** 3 → 0, 4 → 1, 5 → 2, 6 → 3, 7 → 4, 8 → 5, 9 → 6, 10 or more → 7 rows.
- **Combo:** +0 at 0–1, +1 at 2–3, +2 at 4–6, +3 from 7, the bonus only on clears of 4 or more.
- **Perfect clear:** +6. **Burning:** the total ×2, for a burning bubble's clear off a wall.
- **Rainbow:** a rainbow clear counts all its color groups as one clear. It can reach 11 bubbles
  (five pairs and the rainbow), so the table goes that far.

### Burning bubbles

Built as v1's idea: a burning bubble multiplies a clear only off a wall (×2 by default), attack
and points alike, and burns out when it lands. `burning: { perBag, everyBags, multiplier }`
(`perBag` 0: off). Which bubbles burn comes from the bubble RNG, and the queue's border shows the
color of the next burning one before it reaches the preview. On in versus, one per bag, to
playtest. Still open: whether a burning bubble should stay burning on the board, to set up.

### Rainbow meter

Combo is its main source.

- Kept in tenths, full at 20.
- **By clear size:** 3 → 1, 4 → 2, 5 → 3, 6 or more → 4. **Combo:** +1 at 1, +2 at 2, +3 at 3, +5
  from 5. A shot that clears nothing: +0.5.
- Rainbow clears fill it too, by a setting from 0 to 100 %.
- Using it is its own input: the current bubble becomes the rainbow, and hold is off until it's
  shot.
- Between rounds: a start value, and a % of the meter carried into the next round.
- Built with these numbers as first guesses, on in versus. A rainbow that clears nothing stays
  on the board as a joker that matches every color.

## Ideas we never tried

We never reached the experimentation phase. Gameplay:

- **Burning bubbles:** irregular bubbles that send twice as much when cleared by a wall bounce.
- **Rainbow meter:** fills up; when used, it turns a bubble into every color at once. This opens a
  strategy of grouping pairs of different colors so one shot hits them all.
- **Garbage that builds up:** incoming garbage forms on top of row 0 over time and pushes the board
  down once full. Players can see its colors coming and prepare.
- **Bazaar mode:** a mode inspired by competitive auto-battlers and roguelikes (competitive Balatro,
  for example): resources, lives and random upgrades.

Visuals:

- **Gears for aim speed:** the aim toggle switches the cursor's speed, like shifting gears. Each
  player's aim speeds are drawn as gears (smaller is faster) and the button flips between two
  chosen gears. Looks great, gives sound design a hook and shows which settings the opponent plays
  with.
- **Color windows:** the current bubble's color opens a masked window onto a themed animated
  background on the board. A red bubble reveals fire as it travels, and so do the red bubbles in
  the grid, while the other colors dim.
- Many more polish ideas: the goal of all those animation-framework rewrites.
