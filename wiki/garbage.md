# Garbage

Clears attack your opponent: they send rows of garbage that push the other board down. Garbage
waits a moment before it lands, and your own clears can cancel it first.

## Attack

Every clear sends rows according to the [attack table](glossary.md#attack-table): by how many
bubbles it went past the clear size, and by your [combo](combo.md). A [perfect
clear](glossary.md#perfect-clear), leaving your board empty, sends extra rows on top. In ranked,
garbage then comes back onto your own board ({versus/ranked.perfectClearRows} per perfect clear),
so it never stays empty. A [burning bubble](burning-bubbles.md) off a wall multiplies the clear.

## Incoming garbage

Rows sent to you don't land right away. They wait for the [garbage
delay](glossary.md#garbage-delay), shown by the incoming meter beside your board. Then they push
in at the top, moving everything down. Only a few land at once (`maxGarbageAtOnce`); the rest wait
another delay.

## Cancelling

A clear first cancels rows still waiting to land on your own board, newest first. Only what's
left over is sent on. So a good answer to an attack is a clear of your own, quickly.

## How messy a row is

Each garbage row comes in at a [messiness](messiness.md): how many colors it mixes and how many
pairs it leaves for you to use.

## Rows pushed on a timer

Some modes also push rows in on a timer, like a falling speed (`pushEvery` and `pushRows` in the
[levels](glossary.md#level)). [Survival](survival.md) is all about it.

## Game design

Even though perfect clears are very cool, the way they work right now sucks. Once you get one
(which sends a lot of garbage), it isn't hard to get another: create a pair, put all the other
colors on it as a string, and clear that pair. That guarantees a perfect clear and is even more
dumbed down than sorting colors. Shooting onto a string needs no aiming at all.

Instead, a perfect clear should probably be followed by a refill. Let's write that down as a
change for the versus modes.

_Built: ranked refills `perfectClearRows` rows after a perfect clear._

For attack in general I see these vectors to design with:

- the number of bubbles cleared by the shot;
- the current [combo](combo.md);
- time scaling: how deep we are into a match;
- the [wall bounce](burning-bubbles.md) bonus of burning bubbles;
- the [messiness](messiness.md) of the attack sent.
