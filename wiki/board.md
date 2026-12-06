# The board

The board is where your bubbles stick: a honeycomb of rows hanging from the top, with a death
line near the bottom. Clear bubbles to keep it short, and don't let it grow past the line.

## Rows and columns

A board has `columns` bubbles across and `rows` rows down to the [death line](glossary.md#death-line).
Rows alternate between full and small: a small row has one bubble less and sits half a bubble in,
so the bubbles of one row nest between those of the next, as in a honeycomb.

## The death line and the death rows

Below the death line are a few more rows, the [death rows](glossary.md#death-rows). Bubbles may end
up there, but it's dangerous:

- **Your own shot.** A shot that lands in the death rows and clears nothing tops you out. A shot
  that lands there and clears something keeps you alive: a [clutch clear](glossary.md#clutch-clear).
- **Garbage.** When [garbage](garbage.md) lands and pushes any bubble into the death rows, you top
  out at once.

## Topping out

Topping out ends your game: in [sprint](sprint.md) and [highscore](highscore.md) the run is over,
in [survival](survival.md) your time stops there, and in [versus](versus.md) you lose the round.

## Game design

In v1 we had a clutch play rule that kept you alive if you cleared something, even when your
shot was in the death zone. That can't happen anymore the way garbage works today: it's pushed in
on a timer, not after every shot, and a push into the death rows kills you right away.

I would like to bring that clutch play back. My thought is this:

- If any bubble is pushed **beyond** the death zone, the player dies.
- If some bubbles only reach **into** the death zone, the player can still shoot into the field and
  live.
- If they can't shoot into the field anymore and their bubble lands in the death zone, they lose,
  unless that shot cleared something.

_Open: not decided or built yet._
