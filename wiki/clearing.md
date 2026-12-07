# Clearing bubbles

A shot that lands next to bubbles of its color, making a group of {sprint.clearSize} or more, clears that
group. Bubbles left hanging with nothing holding them to the top fall off with it.

## Groups and clear size

A group is bubbles of one color touching each other. When your shot makes a group of at least the
[clear size](glossary.md#clear-size) ({sprint.clearSize}), the whole group clears. A bigger clear sends more
[garbage](garbage.md): what counts is how many bubbles went past the clear size.

## Floating bubbles

Bubbles that nothing connects to the top anymore are floating. In most modes they fall off the
board right after the clear (`floating`). They never send garbage: only the bubbles you cleared
count. In [sprint](sprint.md) they do count towards the bubbles you need to win.

## Wall bounces

A shot can bounce off the side walls on its way up. A bounce on its own gives you nothing extra,
except with a [burning bubble](burning-bubbles.md), whose clear off a wall sends and scores more.

## Game design

Then there's the question of floating bubbles. From earlier playtests I know that if they stick to
the board and leave gaps, it just feels bad to play. Having them fall is close to a permanent
rule: I'm 99 % certain.

But how do we count them? Counting a whole string of attached bubbles towards the clear makes it
harder again to balance the skill and planning a clear of 4 or 5 needs. In a way, players already
get rewarded for a better board: they drop a messy string attached to the clear, and they have a
place to dump unwanted colors to shuffle quickly. With that argument, I'd say them just falling
and not counting is the way to go.

> **An idea worth keeping: dropping bubbles makes your garbage _cleaner_, not bigger.**
>
> Maybe dropping should even be penalized: a clear with attached bubbles falling off should not
> send more garbage, but cleaner garbage instead. I like this idea a lot.

_Open: dropped bubbles don't change the garbage yet._
