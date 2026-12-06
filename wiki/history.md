# History

How blubb.io came to be: two Tetris players, a game museum, and three versions of the same idea.
Written by Simon.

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

## What each version taught us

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
