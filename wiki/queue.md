# Queue and hold

Your next bubbles wait in the queue on the right, and one can be put aside in hold on the left.
The colors come in bags, so no color stays away for long.

## The preview

The queue shows the bubbles after the current one (`previewSize`). Plan your next shots with it.

## Hold

The hold key swaps the current bubble with the one in hold (`hold`). With hold empty, the current
bubble goes in and the next one comes up. Use it to keep a color for later. You can hold once per
shot: after a swap, the next one waits until you shoot. The no hold mod turns it off.

## The bag

The colors come in [bags](glossary.md#bag) (`bagSize`): each bag of {sprint.bagSize} bubbles, out of
{sprint.colors} colors, deals every color once before any repeats, shuffled. So you never wait long for a color.
Everyone in a match gets the same bubbles in the same order: it all comes from one seed. A line in
the queue marks where the next bag starts.

## Game design

The bag system is another thing we took from Tetris. There, each of the 7 pieces goes into a bag
and comes out in random order. As soon as one bag is used up, the next is made and the next 7
pieces follow. This guarantees that a player waits at most 12 pieces to see one again. It helps
against the frustration of never getting a line piece when there's the perfect gap for a Tetris,
and then suddenly receiving 4 in a row. But the consequence was openers and "sorting algorithms".
For example, the "mech TSD" strategy lets a player build the same thing over and over to do a
T-spin the same way each time, because the 7-bag gives all seven pieces exactly once, which can
be sorted into a pattern.

The same problem came up in blubb.io, but worse. On an empty board, the only decision left was to
sort the bubbles or to build a falling string. That's the main reason sprint doesn't start on an
empty board: it became very clear very fast. Same for a 1v1 match: an empty board leaves the
player as a sorting algorithm, which is boring. We haven't tested how players act on an empty
board with burning bubbles and the rainbow meter. My prediction is that there's still a pretty
clear "best solution", which becomes the same thing as sorting, even with the 10-bag throwing in a
wrench here and there.

The bag size needs more exploring:

- If my memory serves right, true randomness led to moments that felt bad, not getting what you
  needed. Maybe that's okay, since both players have the same seed behind the queue. But I feel
  the statement holds regardless, and most game modes are single player after all.
- A clean 7-bag (each color once) also felt weird. It's harder to say why, but the game felt
  "solved". If you wanted to prepare a single and a double next to each other for a clear of 4,
  you'd have to dig through 3 whole bags first. That's a lot of bubbles for a move we thought was
  cool, so as a player I went back to just sorting colors.

Maybe the bag size should even change over time: from a clean 7, to a messier 10, to 14, to fully
random, at least in versus. I like that idea, because early on the randomness comes from the
prefilled board, and since we want rounds to come to an end, more random bubbles would lead there
eventually, and calculably.

_Open: the bag size is the same all game today._
