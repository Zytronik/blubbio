# Highscore

You have {highscore.timeLimit} to score as many points as you can. Bigger clears, combos and clears off a wall score
more. Highscore has several versions to try, each with its own leaderboard.

## Points

Every clear scores by its size and your [combo](combo.md), plus points per bubble cleared and per
bubble dropped, and a bonus for a clear off a wall (`score`). Some versions raise the points as
the level goes up.

## The versions

| Version | How it plays                                                                                                                                   |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Steady  | Fixed points, the same difficulty the whole run                                                                                                |
| Rising  | Like Tetris blitz: the level goes up with bubbles cleared, with messier rows, shorter delays, rows pushed on a timer and more points per clear |
| Timed   | The [messiness](messiness.md) steps up at set times                                                                                            |
| Fading  | Timed, while the aim line and the landing bubble fade out as the run goes on                                                                   |
| Mods    | Steady, with mods to pick before a run                                                                                                         |

## Mods

Before a run in the Mods version you can turn on mods, each making the game harder (or easier) and
changing your points by its own %:

| Mod         | Does                           |
| ----------- | ------------------------------ |
| No landing  | Hides the landing bubble       |
| No aim line | Hides the aim line             |
| Messy       | Messier rows                   |
| Easy        | Cleaner rows, for fewer points |
| Rush        | Garbage lands sooner           |
| Pressure    | Rows pushed on a timer         |
| No hold     | Turns hold off                 |
| Short queue | A shorter preview              |

The leaderboard shows which mods a run used.

## What's saved

Only runs that last the full {highscore.timeLimit} are saved, with their replay. A run that tops out early
can still be downloaded as a replay file.

## Game design

Compared to sprint, where you clear 100 bubbles as quickly as possible against the clock, in
highscore players have 2 minutes to gather as many points as possible. To find the points system
we wanted several prototypes to test:

- **Static points.** The combo table turned into points, with the same difficulty for the whole
  two minutes, so the score grows linearly.
- **A ramp.** The difficulty rises and so does the score. In tetr.io, blitz works like this: the
  better you play, the faster the pieces drop and the harder it gets to play well, which in turn
  gives you more points. I prefer this method. The levers we have are the garbage messiness, the
  refill time and the landing preview.
- **Messiness at fixed times,** and a version where the aim guides also fade over time until
  they're gone.
- **osu-style mods,** which Omar likes: the difficulty levers become a constant score multiplier
  on top of the static points.

Since there are several ways to score, each version gets its own leaderboard, with a column
showing which mods were on.

More ideas we haven't tried: **sudden death** (a shot that clears nothing costs a row), an
**accuracy multiplier** (shots that clear nothing lower it, clears raise it back: clean play over
spam) and a **daily seed** (everyone plays the same seed that day, on its own small leaderboard).
