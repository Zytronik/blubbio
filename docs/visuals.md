# Visuals

`packages/visuals` draws the boards with Pixi. The app passes in the colors (`Palette`) and the
board's state each frame; nothing here changes the game.

## Pixi's limits

- Pixi splits a circle into segments by its radius in world units, about one per bubble. That is
  too few once the board is scaled to the screen, and bubbles get corners. `arcPoints` draws every
  circle with `SEGMENTS_PER_TURN` segments, so they stay round at any size.
- Every renderer on a page shares Pixi's batch pool. Releasing it while another board still draws
  hands that board destroyed batches (null textures), so only the last board to go releases it
  (`liveRenderers`).
- Pixi's `resizeTo` follows only the window's resizes, not its host's. A board's host changes
  size with its layout (a replay's controls and graph, a panel opening), so the renderer watches
  the host itself (`ResizeObserver`). The canvas sits absolutely in its host, so it never sets the
  host's size.
- Pixi is imported when the first game loads (`BoardRenderer.preload`), so it isn't part of the
  app's first download.

## The bubble's look

The bubble copies v2's overlay image (`bubbleOverlay.png`). `RIM`, `SHINE` and `SHADE` are in
shares of the radius and in screen angles (0 to the right, clockwise): a light rim, a shine at the
top right and a shade at the bottom left. The shade is the bubble less a circle at (0.52, -1.43)
with radius 1.9; its angles are where the two meet.

## The side panel

- The hold box fades while holding isn't allowed: after a hold, until the next shot.
- The rainbow meter fills the space under the hold box from the bottom, faint until it's full.
- The queue's border takes the color of the current bag's burning bubble. A line marks the first
  bubble of each bag, and the queue always ends with a whole bag.

## Effects

- The engine places a shot bubble at once; it never flies. So the shot shows as a streak along
  its path (`shot.path`, then the cell it lands in), in the bubble's color with a light core,
  strongest where it lands, gone in `STREAK_MS`, with a flash on the landing cell.
- Cleared bubbles grow and fade; dropped ones fall as they fade (`POP_MS`).
