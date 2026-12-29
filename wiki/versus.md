# Versus

Two players, two boards, the same bubbles. Clears send garbage to your opponent; the first to top
out loses the round. Play in rooms with friends, or in ranked against players of your level.

## A match

- Both players get the same bubbles in the same order, from one seed.
- Your clears [attack](garbage.md) your opponent; their garbage lands on you after a short delay,
  unless your own clears cancel it.
- The first to [top out](board.md#topping-out) loses the round. A match is rounds until someone
  has won enough of them: in a room the host sets it (first to 1 up to 100), ranked is first to 3.
- [Burning bubbles](burning-bubbles.md) and the [rainbow meter](rainbow-meter.md) are on, as in
  every mode.

## Rooms

A room holds up to 8 players. Two play, the rest watch live. The host sets the match up, starts it
and can hand the room over.

The host picks what the room plays: versus, or a race of sprint, highscore or survival. In a race
both players get the same bubbles and nobody sends garbage: the first to the target, the most
points when time runs out, or the last one standing wins the round. Each starts from that mode's
settings, and the host can change any of them, even the colors and the bubbles a clear takes.

## Ranked

Ranked pairs you with a player close to your rating. Your rating moves after every match, and your
rank shows where you stand among everyone else. A rating reads like 1512 ±60. The second number
is how unsure it still is. It shrinks as you play and grows while you're away.

## Lag

Inputs from a player with a slow connection count when they arrive, so lag only ever costs the
player who has it. The garbage delay hides small delays.

## Game design

I'd like round lengths to average around one minute. There might be short rounds, but they should
be rare (or come from a player's strategy). Long outliers shouldn't go over 4 minutes: by then the
scaling should be so high that any mistake, or any good play, decides the match.

A fun thought experiment on how to design an attack table, not a rule: look at both boards at
once. One player might play well and clear more bubbles than they place, but in doing so they put
more bubbles in total on the other player's board. That player might then play well too and send
bubbles back, and so on, until at some point someone tops out. In total, more garbage should be
made than cleared. The biggest flaw in the statement is cancelling, which also destroys bubbles.
