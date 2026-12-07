# Messiness

Every row that comes in, whether garbage, a refill or a pushed row, has a messiness: clean rows
leave pairs you can build on, messy ones mix many colors and leave few pairs. Messier rows are
harder to dig through.

## The levels

Each level of messiness sets how many colors a row draws from and how many pairs it leaves:

| Level       | Feels like                                         |
| ----------- | -------------------------------------------------- |
| `clean`     | few colors, several pairs                          |
| `copyClean` | clean, picking its colors from the row below       |
| `regular`   | more colors, two pairs                             |
| `bad`       | more colors still, one pair                        |
| `worst`     | every color, no pairs                              |
| `v1`        | v1's garbage, which can even make three of a color |

What each level means exactly is a setting (`messiness`). Garbage comes in at the level the
[attack](garbage.md#how-messy-a-row-is) chose: cleaner for bigger clears and for clears that drop
bubbles. Refills and pushed rows come in at the level of the mode and how far into the game you
are (the [levels](glossary.md#level)).

## Cheese

[Cheese](glossary.md#cheese) is the Tetris word for messy garbage: holes all over instead of lined
up. Our messiness levels are the bubble shooter's version of it.

## Game design

The Tetris observation that a high combo with a single line sends a lot of cheese led to the idea
of different messiness levels for the bubbles we generate.

A thought experiment on the clear-size vector: without v1's messiness, there are no cases where a
player already has a triplet on their board. If garbage can't produce triplets, then to clear 4
or 5 the player has to set up three or four bubbles next to each other with a gap to fill later:
otherwise they'd already clear, and couldn't be used for a bigger clear. With the no-triplets rule
in the garbage, the clear size can be rewarded a lot more, since a clear of 4 or 5 had to be set
up by the player in some way. There can still be luck involved.

But v1's garbage has been a lot more fun to play in sprint so far. Versus is a mess right now, so I
can't judge it there yet. Seeing bigger clusters of bubbles gives the player a clear goal and a
reward for reaching it. It's a lot faster to play, and a string hanging off a cluster happens a
lot more, which is part of that speed.

Survival is the best place to feel the difference between messiness levels right now, and it's
very subtle. A player who doesn't know messiness exists probably feels it got harder, but can't
say why, other than more garbage coming in. I wonder if there's a way to make this more obvious.
Maybe it's a skill players learn over time. My worry is that something feels unfair even though
it was intended by the rules. I'm thinking of a clear indicator of the messiness while the
garbage row forms over the player's board.

_Built: the attack decides how messy its garbage is, cleaner for bigger clears and for drops.
Still open: a messiness indicator._
