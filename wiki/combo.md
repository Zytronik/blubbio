# Combo

Clearing on shot after shot builds a combo. Each clear in a row counts one more; a shot that
clears nothing breaks it back to zero. A higher combo sends more garbage and fills the rainbow
meter faster.

## How it counts

Your combo is the number of clears in a row before this shot. The first clear is combo 0, the
next one combo 1, and so on, until a shot clears nothing.

## What it does

- **Attack.** The [attack table](glossary.md#attack-table) adds a share of your combo in rows,
  set per clear size, up to the most rows each size may send.
- **Points.** In [highscore](highscore.md), the points table does the same.
- **The rainbow meter.** A clear fills the [rainbow meter](rainbow-meter.md) by its size and by
  the combo after it.

## Game design

Right now combo is way too powerful.

Back in our v1 days, garbage only landed on your board after a shot, so taking your time to find
the highest possible combo was the optimal way to play. Now there's counterplay to that strategy:
just being fast. Garbage suddenly appearing pressures the opponent, and they can't think as long
as they'd like anymore. It also messes with their aim, since their alignment probably won't work
anymore after garbage pushes everything down. That was a pleasant surprise to me: just pushing
garbage on a timer already fixed a bad dynamic we had before.

But combo still gets out of hand way too quickly. Reaching a combo of 4 while your opponent
didn't basically guarantees victory.

To counter this we thought about the [rainbow bubble](rainbow-meter.md), as a different way to
reward a high combo, if we were to lower or even remove the extra garbage a clear sends for its
combo.

In Tetris, a single line clear at a high combo sends a lot of cheese. Should the same apply to our
game? That thought led to the idea of the garbage you send having its own
[messiness](messiness.md).

_Built: the attack table adds a % of the combo per clear size, and the attack sets its own
messiness. Combo itself doesn't make garbage messier: bigger clears send cleaner rows._
