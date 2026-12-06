# Sprint

Clear {sprint.clearTarget} bubbles as fast as you can. The clock runs from "Go!" until your last one;
your best time goes on the leaderboard.

## How it plays

- You play alone, on a board that starts with a few rows of bubbles.
- Bubbles you clear and bubbles that [fall](clearing.md#floating-bubbles) both count towards the {sprint.clearTarget}
  (`clearTarget`).
- Rows are kept filled (`refillRows`): once a top row has a gap, every row from there down fills
  again. The new rows come in like [garbage](garbage.md), after a short delay.
- A row that pushes a bubble into the [death rows](board.md#the-death-line-and-the-death-rows)
  tops you out, and the run is over.

## What's saved

Only a finished sprint, one that reached {sprint.clearTarget}, is saved with its replay and goes on the
leaderboard. A topped-out run can still be downloaded as a replay file.

## Game design

Sprint is played alone: no opponent surprises you, only digging too deep without clearing
elsewhere. The garbage delay is short on purpose: waiting seconds for a refill was annoying.

Refill keeps the flow going. Once a top row has a gap, refill fills every row from there down, not
just the missing ones: with a bag of 10, a single leftover bubble could otherwise take almost two
bags to clear.

We don't play sprint on an empty board, because on an empty board all that's left is sorting
colors (see [the bag](queue.md#game-design)).

Sprint luck is an open problem: depending on the seed, a sprint can be finished in 10 seconds or
less, through luck rather than fast play.
