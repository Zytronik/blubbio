# Rainbow meter

Clears fill the rainbow meter under hold, combos most of all. When it's full, press the rainbow
key: your current bubble becomes a rainbow that matches every color, and can clear several groups
at once.

## Filling it

- A clear fills it by its size and by the [combo](combo.md) after it.
- A shot that clears nothing still fills it a little.
- A clear made with a rainbow fills it too, by less or not at all, depending on the mode.

## Using it

When the meter is full, the rainbow key (Z by default) turns your current bubble into a rainbow
and empties the meter. [Hold](queue.md#hold) is off until you shoot it. It can be a [burning
bubble](burning-bubbles.md) too: a burning rainbow off a wall multiplies its clear.

## What a rainbow clears

A rainbow matches every color. Where it lands, every group of a color it touches that reaches the
clear size clears, all together as one clear. Two pairs of different colors next to each other,
hit with a rainbow, clear both at once.

A rainbow that clears nothing stays on the board as a [joker](glossary.md#joker): a bubble that
matches every color, for a later shot to clear through.

## Between rounds

In a [versus](versus.md) match, each round can start with part of the meter you ended the last
one with. Every mode has the meter on.

## Game design

A rainbow bubble counts as all colors at once, so it can clear a lot more than the usual 3, 4 or
at most 5 bubbles. The biggest clear you can build yourself becomes about 10: a shot into the
middle of five bubbles, each with one neighbor of its color.

The rainbow bubble should solve two problems:

1. **Combo.** It's a different way to reward a high combo, if we lower or even remove the extra
   garbage a clear sends for its combo.
2. **Strategy.** Right now the goal seems rather easy: shoot each bubble at the nearest cluster of
   its color, either straight into it for a clear or next to it for a potentially bigger clear.
   There are no chain reactions or residue shapes like most puzzle games have, and the bubble
   shooter concept lacks depth in that regard. Rainbow bubbles give the player another way to look
   at their board: suddenly two different colored pairs next to each other become valuable, for
   a rainbow that clears both at once.

The meter carries over between rounds: if I lost with a full bar, the next round should start
close to full. How much carries over and how much everyone starts with are settings, as is how
much a rainbow clear feeds the meter, in case it snowballs.
