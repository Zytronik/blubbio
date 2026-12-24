# Glossary

Every word the game uses, in one place: what players say, and every game setting, with its name
in the code.

## Playing

### Aim line

The line showing your shot's path from the launcher, off the walls, fading out along the way. How
much of the path it covers: `aimLength`, in %.

### Aim limits

The lowest and highest angle the launcher turns to, in degrees: `minAngle` and `maxAngle`.

### Aim speed

How fast the launcher turns, in degrees per second. A player's own setting, with a second speed
on the aim toggle.

### Attack

Rows of garbage a clear sends. See [garbage](garbage.md).

### Attack multiplier

How much bigger every attack gets as a game goes on, in %: 150 sends half as many rows again, rounded
down. Set per level, so a match can escalate: `attackMultiplier`.

### Attack table

What a clear sends, by its size: rows, plus a % of the combo up to a most, at a messiness, and a cleaner one
when the clear also drops bubbles. A burning bubble's clear off a wall has rows of its own, and a
perfect clear adds a bonus: `attack`. See [garbage](garbage.md#attack).

### Bag

The colors come in bags: each bag holds every color before any repeats, shuffled. Bubbles per bag:
`bagSize`. See [the queue](queue.md#the-bag).

### Bubbles to win

The bubbles a sprint needs, cleared and dropped: `clearTarget`.

### Burning bubble

A bubble whose clear off a wall sends and scores by the burning rows of the attack and points
tables: `burning` (how many per bag, from which bag, and how many bags apart). See [burning
bubbles](burning-bubbles.md).

### Cancelling

A clear first cancels garbage still waiting to land on your own board.

### Cheese

Tetris' word for messy garbage. Ours is [messiness](messiness.md).

### Clear

A shot that makes a group of its color big enough to disappear.

### Clear size

Bubbles of one color that clear together, {sprint.clearSize} in every mode: `clearSize`. Only a
room's host can change it.

### Clutch clear

A shot that lands in the death rows but clears something, and so keeps you alive.

### Colors

How many bubble colors a game uses: `colors`. Only a room's host can change it.

### Columns

Bubbles across a full row: `columns`. A small row has one less. Only a room's host can change it.

### Combo

Clears in a row; a shot that clears nothing ends it. See [combo](combo.md).

### Death line

The line near the bottom of the board. Rows below it are the death rows.

### Death rows

Rows past the death line: `deathRows`. A shot landing there that clears nothing tops you out, and
so does garbage pushing a bubble there. Only a room's host can change it.

### Dropped bubbles

Bubbles that fall off because nothing connects them to the top anymore. Whether they stay, fall,
or fall and count towards a sprint's goal: `floating`.

### Flight hitbox

How close a flying shot may pass a bubble without sticking to it, in bubbles: `flightHitbox`.
Smaller lets shots squeeze through narrower gaps. Only a room's host can change it.

### Garbage

Rows that push in at the top of your board: sent by an opponent, refilled or pushed on a timer.
See [garbage](garbage.md).

### Garbage delay

How long garbage waits before it lands, in ms. Set per level.

### Head start

Where on survival's levels a player may start a run: `headStarts`, in ms. See
[survival](survival.md#head-start).

### Hold

Putting the current bubble aside for later, swapping it with the one held: `hold` allows it
once per shot, as often as you like, or not at all.

### Incoming meter

The bar beside your board showing garbage on its way, and how soon it lands.

### Joker

A rainbow left on the board after a shot that cleared nothing. It matches every color.

### Landing bubble

The faint bubble where your shot will stick: `landingBubble`, in %. Off in every mode; only a
room's host can turn it on.

### Level

A stretch of a game with its own messiness, garbage delay, rows pushed on a timer, points and
attack multiplier:
`levels`. What starts the next one, game time or bubbles cleared: `levelBy`.

### Messiness

How messy a row that comes in is: how many colors it mixes and how many pairs it leaves. What each
level means: `messiness`. See [messiness](messiness.md).

### Messiness at the start

The messiness of the rows a game starts with: `prefillMessiness`. Each row draws its own, by the
share each level gets.

### Passkey

A way to sign in without typing your password: Face ID, Touch ID, Windows Hello, your phone or a
security key. Add one on the Profile tab in Settings, then pick it on the sign-in screen. Your
password keeps working. The Linux app can't use passkeys, so sign in with your password there.

### Perfect clear

A clear that leaves your board empty. It sends extra rows.

### Points

What a highscore run scores: `score`, the points table. See [highscore](highscore.md#points).

### Prefilled rows

The rows a game starts with, each mode its own: `prefillRows`.

### Preview

The bubbles shown after the current one: `previewSize`.

### Rainbow

A bubble that matches every color, made with a full rainbow meter: `rainbow` sets the meter up.
See [the rainbow meter](rainbow-meter.md).

### Refill

Rows kept filled in sprint and highscore: `refillRows`. Once a top row has a gap, every row from
there down fills again.

### Rows

Rows down to the death line: `rows`. Only a room's host can change it.

### Rows landing at once

Garbage rows that land together; the next ones wait another delay: `maxGarbageAtOnce`.

### Rows refilled after a perfect clear

Garbage rows a [perfect clear](#perfect-clear) queues on your own board, at the level's messiness,
so it never stays empty: `perfectClearRows`. Ranked only.

### Seed

The number every color, every garbage row and every burning bubble in a game comes from. Everyone
in a match shares it.

### Time limit

How long a highscore run lasts, in ms: `timeLimit`.

### Top out

Losing: a shot landing in the death rows that clears nothing, or garbage pushing a bubble there.

### Wall bounce

A shot bouncing off a side wall on its way up.
