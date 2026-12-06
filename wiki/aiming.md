# Aiming

You aim the launcher at the bottom of the board left and right, then shoot. The aim line and the
landing bubble show where the shot will go; the better you get, the less you need them.

## Turning the launcher

- **Aim speed** is how fast the launcher turns while you hold left or right, in degrees per second.
  You set it yourself in Configuration, under Handling.
- **The aim toggle** switches to a second speed while you hold it, slower for fine aim or faster
  for big turns. Both speeds are yours to choose.
- **Aim limits.** The launcher turns between a lowest and a highest angle (`minAngle` and
  `maxAngle`), so you can't shoot flat along the bottom.

Your handling is part of the game: replays and opponents play your board with the speeds you
played with.

## The guides

- **The aim line** follows the shot's path, off the walls too, fading out along the way. How much of
  the path it covers is `aimLength`.
- **The landing bubble** shows where the shot will stick. It's off, but a room's host can turn it on
  (`landingBubble`).

Some modes fade the guides out as a game goes on, and some [mods](highscore.md#mods) turn them off.

## The flight

A shot flies straight and bounces off the side walls (a [wall bounce](clearing.md#wall-bounces)).
It sticks where it touches a bubble or the top. How close it may pass a bubble without touching is
the [flight hitbox](glossary.md#flight-hitbox).

## Game design

What the bubble shooter concept has is aim. Right now we show the full trajectory of a shot: the
line it follows and where it lands. We don't have an animation yet of how the bubble travels,
which makes things extra hard when these guides suddenly go missing. The game feels very
different as soon as the aiming aids are gone. I can't say yet what feels better: we would have
to build the travel animation first. What I can say is that an indicator makes the game more
about strategy and raises the tempo considerably, which I think is cool. But it's also a very
different design problem.

We can look at Tetris again for travel and aiming guides. Traditional older Tetris only had the
piece falling from the sky. Some modern variants show where the piece would land. The best
players don't need that guidance anymore, as the structure of Tetris allows for 3-step finesse:
each piece can be placed anywhere, in any orientation, with just 3 key presses (as long as it can
fall onto the board and doesn't have to be tucked under something). That means one can memorize
every possible step and build muscle memory for each placement and decision. But visual aid helps
a lot with faster play.

I would assume the same is true for a bubble shooter: the longer people play, the better their
aim becomes, with and without the travel guide. For that reason I think strategy has to be
important, and the game should be balanced around these aiming assists.

Even without 3-step finesse, I can see a world where people internalize certain trajectories for
certain angles. That leads me to an idea: if we ever remove the landing location from the
preview, show the current aim angle as a number near the cursor.

_Open: the travel animation and the angle number aren't built._
