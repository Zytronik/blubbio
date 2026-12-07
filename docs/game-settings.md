# Game settings

What each setting does and which modes use it. Admins edit them per mode and variant at
`/admin/settings`; the fields, their limits and the checks are in
`packages/shared/src/game-settings.ts`, the values in `packages/game/src/settings.ts`. A variant
plays its latest version (`mode_settings`); a save that changes it starts a new version, which
for a solo mode is a new season of its leaderboard.

What each term means for players: [the glossary](../wiki/glossary.md).

Every setting has a scope (`SettingField.scope`):

- **global**: the same in every mode and variant, so the modes stay consistent. The admin page's
  Global tab edits them; `PUT /api/admin/game-settings/global` saves them into every variant
  (`withGlobalSettings`), each that changes getting a new version.
- **mode**: each variant's own, on its mode's tab, only where the mode uses it.
- **lobby**: `colors` and `clearSize`. Admin modes play the default (`SPRINT_SETTINGS`); only a
  room's host changes them.
- **fixed**: `minAngle`, `maxAngle` and `messiness`. Never changed: `gameSettingsError` refuses
  anything but the default, in admin modes and rooms alike.

A room plays `standard` (versus, from ranked's settings) or a race of sprint, highscore or
survival (`LOBBY_MODES`), from that mode's default variant. The host may change every setting but
the fixed ones (`roomGameError`). A race's rounds silence the attack table (`roundSettings`):
nobody sends garbage, and the round goes to the first board that wins (reaches `clearTarget`, or
the most points at `timeLimit`) or to the last one standing (`matchResult`).

A tab shows only the settings its mode uses. The others keep their values unseen, so the engine
always gets every key.

## Board

The game's rules, lobby only: `columns`, `rows`, `deathRows` (rows past the death line),
`colors`, `clearSize` (bubbles of one color that clear) and `flightHitbox` (how close a flying
bubble may pass others, in bubbles). `minAngle` / `maxAngle` (aim limits, degrees) are fixed.

## Bubbles

All global, but `landingBubble`.

- `bagSize`: bubbles per bag of colors.
- `previewSize`: bubbles shown after the current one.
- `hold`: `off`, `once` (a swap waits for the next shot) or `infinite`.
- `aimLength`: how much of the shot's path the aim line covers, in %, fading out along it. Only
  drawn, never played, so changing it changes no game.
- `landingBubble` (lobby only, 0 elsewhere): how much of the landing bubble shows, in % of what
  the level shows. Only drawn, like `aimLength`.
- `burning`: burning bubbles. `perBag` of them burn in bag `fromBag` (from 1) and every
  `everyBags`-th bag after it (`perBag` 0: none, at most the bag size), picked by the bubble RNG
  after the bag's colors, so with none the colors come as before. A burning bubble that clears off
  a wall (one bounce or more) sends and scores by the attack and points tables' `burningBySize`
  rows; a clear without a bounce counts as usual. It burns out
  when it lands: on the board it's an ordinary bubble. The queue always holds the next one past
  the preview, and the preview's border takes its color.
- `rainbow`: the rainbow meter, or null for none. In tenths: it's
  `full` at that, and a clear fills it by `byExtraBubbles` (by bubbles past `clearSize`) plus
  `byCombo` (by the combo after the clear), each list's last entry for anything bigger, a rainbow
  clear by `fromRainbow` % of that, and a shot that clears nothing by `perMiss`. Full, the
  `rainbow` key turns the current bubble into a rainbow and empties the meter; hold is off until
  it's shot. A rainbow clears every color group it touches at `clearSize` or more, together as one
  clear; one that clears nothing stays on the board as a joker that matches every color. A game
  starts at `start`; each later round of a match at `start` plus `carried` % of what the board
  ended the round before with (`nextRoundRainbow`), up to full.

## Rows

Each mode's own.

- `prefillRows`: the rows a game starts with.
- `prefillMessiness`: their messiness, by weight: the % of rows of each level, adding up to 100.
  Each row draws its own with the garbage RNG.
- `refillRows` (sprint, highscore): rows kept filled. Once a top row has a gap, every row from there down is
  filled again.
- `floating`: what happens to bubbles cut off from the top: they stay, fall, or fall and count
  towards `clearTarget`.
- `clearTarget` (sprint): bubbles to clear to win. A sprint needs one.

## Levels

A game is one or more levels. Sprint and versus have one, so they play as they always did.
Survival is all levels: rows pushed ever faster are what ends a run, so its last level must push.

- `levelBy`: what a level's `from` counts, game time (ms) or bubbles cleared and dropped.
- `levels`: the first starts at 0, each later one after the one before. Each level sets:
  - `messiness`: of the rows the board adds itself while it lasts (refills, pushed rows, perfect
    clear rows); garbage brings the attack's.
  - `garbageDelay`: ms before an incoming row lands. Versus needs at least
    `MIN_VERSUS_GARBAGE_DELAY_MS` on every level, for lag.
  - `pushEvery` and `pushRows`: rows pushed in on a timer, a bubble shooter's falling speed;
    `pushEvery` null pushes none. A level that starts pushing pushes first `pushEvery` after it
    starts; one that keeps pushing carries on from the last push at its own pace.
  - `aimLine` and `landing`: how much of the aim line and of the landing bubble shows, in %. Levels
    by time fade them towards the next level's values.
    How far the line reaches is `aimLength`, and the landing bubble is scaled by `landingBubble`.
  - `scoreMultiplier`: % of the points.

- `headStarts` (survival): where on the levels a player may start a run, in ms, each where a
  level starts (levels by time only); empty offers none. `applyHeadStart`
  (`packages/game/src/head-start.ts`) makes the level there the first, at 0, and moves the later
  ones as much earlier. Like mods, the engine never sees a head start, only the settings it makes;
  a run ranks by the time it reached: its head start plus how long it lasted.

When several things fall due at once, they happen in this order: the time limit, a row landing, a
new level, a push.

The levels table can be generated from curves (`levelsFromCurves`,
`packages/shared/src/level-curves.ts`): a level every step up to the last, each lever holding its
first value until its start, then following its shape (linear, slow start, fast start or
geometric, the same ratio every step) to its last value at its end. Messiness steps up where the
admin says. Levels equal to the one before merge. The curves aren't stored: the table they write
is what's saved and played, so it can still be edited by hand.

## Garbage

- `maxGarbageAtOnce` (ranked): rows that land together; the next ones wait another delay.
- `perfectClearRows` (ranked): garbage rows a perfect clear queues on the player's own board, with
  the current level's messiness and garbage delay (an attack can cancel
  them).
- `messiness` (fixed): what each messiness level means, in colors and pairs per row. A game with
  fewer colors than a level asks for draws from the colors it has.
- `attack` (ranked): what a clear sends, by its size from `clearSize` (`bySize`, the last row
  for every bigger clear; `burningBySize` for a burning bubble's clear off a wall): `rows`, plus
  `perCombo` % of the combo before it, rounded down, at most the row's `maxRows`, plus
  `perfectClear` for an empty board. The
  rows come at the row's `messiness`, or its `droppedMessiness` when the clear also dropped
  floating bubbles: the receiver queues them at that, not at their level's. The garbage input
  carries it, so replays keep it (rules version 4).

## Score

Highscore uses these: a run needs a time limit and points. Survival has neither: it ends by
dying, never on time or bubbles cleared.

- `timeLimit`: ms. When it runs out, the game is won at that time. Versus has none.
- `score`: points for a clear, or null for none. Like the attack table, by clear size
  (`bySize`, `burningBySize`): `points` plus `perCombo` points per combo, plus `perfectClear`,
  `perBubble` (each bubble cleared), `perDropped` (each bubble that falls) and `bounceClear` (a
  clear off a wall). A clear scores ⌊(table + bubbles + dropped + bounce) × level % ÷ 100⌋.

## Mods

`mods`: the mods a mode offers players before a game, each with its own % of the points, or null
when not offered. `applyMods` (`packages/game/src/mods.ts`) turns the chosen ones into plain
settings, so the engine, replays and watchers never see mods.

| Mod          | Does                                      | Its values              |
| ------------ | ----------------------------------------- | ----------------------- |
| `noLanding`  | Hides the landing bubble                  |                         |
| `noAimLine`  | Hides the aim line                        |                         |
| `messy`      | Every level's messiness                   | `messiness`             |
| `easy`       | Every level's messiness; not with `messy` | `messiness`             |
| `rush`       | Every level's garbage delay               | `garbageDelay`          |
| `pressure`   | Pushes rows on every level                | `pushEvery`, `pushRows` |
| `noHold`     | Turns hold off                            |                         |
| `shortQueue` | A shorter preview, never a longer one     | `previewSize`           |

Each mod scales every level's `scoreMultiplier` in turn, in `MOD_IDS` order, so the same mods
always give the same total.

## To review after playtests

Notes for the settings page review, collected while the levels came in:

- **Units.** Times are entered in ms (delays, push timer, time limit, levels by time). Seconds
  would read better; the stored values can stay ms.
- **A level's start.** Its unit depends on `levelBy`, which the levels table doesn't know, so its
  column says "ms or bubbles". Pass `levelBy` in, or edit the two together.
- **Adding a level** copies the last one, starting 1 after it; a step that fits `levelBy` (30 s, or
  50 bubbles) would need less typing.
- **Hidden settings** keep whatever value they had: versus' `refillRows`, for one. A mode could
  reset them to the defaults on save, or the page could show them folded away.
- **Points reuse the attack table's shape** (`flat`, `perCombo`, `perHalfCombo`). Fine for a first
  table; a points table may want its own combo curve.
- **`maxGarbageAtOnce` also holds back pushed rows:** two rows pushed at once land one delay apart
  when it's 1. Decide whether pushes should skip it.
- **Levels in versus** run on each board's own clock or count. By bubbles cleared, the better player
  gets the harder level. Worth deciding before ranked uses levels.
- **Mod conflicts** are fixed in code (`MOD_CONFLICTS`); an admin can only stop offering a mod.
- **How faded the guides start** (the aim line at 50 %, the landing bubble at 30 %) is in the
  renderer, not the settings.
- **The incoming-garbage meter** fills over the current level's delay, also for rows queued in the
  level before.
- **The messiness levels** `copyClean` and `v1` exist to compare against; prune them once the new
  attack table is in.
