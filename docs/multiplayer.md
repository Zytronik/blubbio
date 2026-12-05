# Multiplayer

How a versus match is played online: what crosses the network, who computes what, and the
numbers to tune in playtests. Rooms and their lobby are in `AGENTS.md`.

## The idea

Only inputs and their time cross the network. There is no "send garbage" or "I won" message:

- Every client and the server compute every board from the same inputs, in one match simulation
  (`packages/game/src/match.ts`).
- An attack becomes garbage on the opponent at the shot's own time, the same on every machine.
- Editing your own board does nothing: everyone else computes it from your inputs.

The engine already makes this cheap. `step` is pure and deterministic, so an old state is a free
copy, and replaying a few inputs is fast.

```
client A ── input {t} ──▶ server ── {seat, input} ──▶ client B
         ◀── ack {t} ───┘   │ every 100 ms: plays the inputs that can no longer change
                            └─▶ both clients: tick {t, hash, graces}; at the end: match:end
```

Everything goes through our server over the socket.io connection the rooms already use. TCP keeps
messages on one connection reliable and in order, so there is no loss or reorder handling of our
own (v1's lesson).

## One clock

The server's clock is the reference. `ClockService` (web) asks the server for its time a few
times at each match start and keeps the fastest answer. The match starts at `startsAt`,
`MATCH_LEAD_MS` after the start message. Game time is server time minus `startsAt`, in whole ms.

## Rollback on the client

`MatchClient` (`packages/shared/src/match-client.ts`) is one player's side of the match:

- Your own inputs apply at once and are sent.
- Your opponent's inputs arrive late. Each is slotted in at its own time, and the match is
  replayed from there. States are kept per input, so rewinding is an index.
- The match order is `(t, seat)`, each player's own order kept.

A rewind is mostly invisible. Your opponent's input only reaches your board as garbage, and garbage
waits its level's `garbageDelay` before it lands. While the rewind is shorter than that, only your
incoming-garbage meter changes. On your opponent's board their shots appear when they arrive, and a
late key release snaps their aim back a little.

## Input grace: the number to tune

The input grace is how late an input may reach the server and still count at its own time. Each
player has their own:

- It's the 90th percentile of how late their last `GRACE_SAMPLES` inputs arrived, plus 50 ms,
  within `INPUT_GRACE_MS` (100 to 500 ms). The widest is used until their first input.
- An input later than that is moved forward to `now − grace`. The ack carries the time the server
  took, and the sender moves their own copy. Lag costs the laggy player, never their opponent.
- Inputs from the future are taken only `CLOCK_ERROR_MS` ahead.

The grace also sets:

- **How far back a cheater can date an input.**
- **How late the server's verdict is.** The server only plays inputs older than the widest grace
  in the match.
- **How deep clients rewind.** About the opponent's grace plus your own lag. It stays invisible
  while that is below `garbageDelay`, so the grace's maximum plus a player's lag must stay under
  every versus level's `garbageDelay` (`MIN_VERSUS_GARBAGE_DELAY_MS`).

The versus screen shows a readout for tuning: ping, each player's grace, how many of your inputs
were moved, the deepest rewind and the resyncs.

## The server referees

`MatchService` (api) holds a `Referee` (`packages/shared/src/match-referee.ts`) per match:

- It accepts each input under the grace rule, acks the time it took and forwards `{seat, input}`
  to the opponent.
- Every `MATCH_TICK_MS` it plays the inputs older than the horizon, `now − the widest grace`,
  which never moves back. It plays each input once and never rewinds.
- Each tick carries the horizon, the match's hash there and the graces. A client whose own hash
  differs asks for the match (`match:sync`) and replays it: v1's desyncs show up and heal.
- A knockout ends the match: the (n − 1)th, so the last board standing wins, and equal knockouts
  are a draw. Leaving forfeits, unless a knockout already decided it. The host can end it without
  a result.
- Registered players get a `versus` game in `games`, counted from the server's own match.

Measured cost: about 8 µs per step and 16 µs per shot. A 3-minute 1v1 is about 1,800 steps, about
14 ms of CPU for the whole match.

## Disconnects

- A dropped connection keeps its seat for 15 s, as in rooms. That board gets no inputs; garbage
  keeps landing.
- Inputs sent on the lost connection may or may not have reached the server. The client drops
  them and, on reconnect, takes the match from `match:sync`.
- A reloaded page or a new tab joins the running match the same way.

## Rounds

A room plays its match in rounds, first to `firstTo` wins. Every round is its own match (new seed,
new `match:start`); between them the server waits `ROUND_PAUSE_MS` while the players see the
score. Only knockouts count; a draw plays the round again. A player who leaves forfeits the
series, also between rounds. Everyone else in the room watches each round like an admin does.

## Watching

Admins can watch a running match from the admin pages. The watcher joins the room's watch
channel and gets the match so far, then every input the server takes, its ticks and the end, as
`watched:*` events, never the players' own `match:*` ones. `MatchWatch` plays the match like a
client without a seat, `INPUT_GRACE_MS.max + MATCH_TICK_MS` behind: by then the server has every
input, so a watcher never sees a rewind. It stays in the room's channel and sees its next games
too.

## Still open

- Rooms hold two players. The engine plays any number of boards, but free-for-all targeting is
  undecided.
- `garbageDelay`, the grace bounds and the attack table are first guesses for playtests.
- Ranked matchmaking.
- Big lobbies: `advanceMatch` moves every board forward on every input, so a match's work grows
  with the square of its players (200 boards × 180,000 inputs ≈ 36 million advances). Fine for
  1v1, too slow at 200, for the referee as much as for clients. The fix comes with free-for-all:
  advance a board only when it gets an input or garbage, or when the match checks for knockouts.
  `advance` is deterministic, so doing it later plays out the same. Replays already avoid it: they
  play each board on its own (`docs/replays.md`).
