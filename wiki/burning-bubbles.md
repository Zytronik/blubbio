# Burning bubbles

Some bubbles in the queue burn. Clear with one off a wall and that clear's attack and points are
multiplied, doubled by default. The queue's border shows the color of the burning bubble in the
next bag.

## How they work

- **Which ones burn.** From a chosen bag on, in every bag or every few bags, one or more bubbles
  burn (`burning`), picked at random from the same seed as the colors.
- **Seeing them coming.** The queue's border takes the color of the next burning bubble in a bag
  after the one you're playing, and changes only when a new bag starts. Get a pair of that color
  ready on a wall.
- **The bonus.** A burning bubble that clears after bouncing off a wall at least once multiplies
  the clear's attack and points, by the attack and points tables' own %. A clear without a bounce
  counts as usual.
- **Burning out.** Once it lands, it's an ordinary bubble.

Every mode has the same burning bubbles: one per bag.

## Game design

Wall bounces are cool, especially without an aim guide, and cool shots should be rewarded. At
first we did that by default: a wall bounce simply sent more lines than a shot without one. But
since there was no animation of the bubble travelling, that became a trivial decision: if you can
do it, you should. Even when it didn't come with a clear, the only "disadvantage" of always
bouncing was the handling: smaller angle changes move the landing spot faster.

That's why we came up with the burning bubble: one random bubble each bag becomes a burning
bubble, which rewards a wall bounce clear and gives a strategic goal to build towards. You see
its color in the queue's border, so you can plan ahead, expose a pair of that color and hit it
off a wall.

It's still not a perfect solution. It doesn't stop a player from shooting every bubble off a wall,
but at least for all the other bubbles the "mandatory inconvenience decision" isn't mandatory
anymore.

_Open: should a burning bubble stay burning on the board, to set up?_
