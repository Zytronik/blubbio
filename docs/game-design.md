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
- **Modern conveniences.** Hold, a queue preview, bag-based colors, adjustable aim speed with a
  precise-aim toggle.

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

## Open problems

- **It devolves into matching 3.** The loop offers little strategy. There are no chain reactions
  and no leftover shapes to build around, as in Tetris or Puyo, so something is missing.
- **Sprint luck.** Depending on the seed, a sprint can be finished in 10 seconds or less: through
  luck, not fast play.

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

- **Gears for aim speed:** the precise-aim button slows the cursor, like shifting gears. Each
  player's aim speeds are drawn as gears (smaller is faster) and the button flips between two
  chosen gears. Looks great, gives sound design a hook and shows which settings the opponent plays
  with.
- **Color windows:** the current bubble's color opens a masked window onto a themed animated
  background on the board. A red bubble reveals fire as it travels, and so do the red bubbles in
  the grid, while the other colors dim.
- Many more polish ideas: the goal of all those animation-framework rewrites.
