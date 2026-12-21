---
name: verify-ranked-rooms
description: Model-check ranked matchmaking and rooms in every order of steps. Use when a change touches apps/api/src/rooms/matchmaking.service.ts, rooms.service.ts, or the ranked, room, connect or disconnect handlers in rooms.gateway.ts.
---

# Verify ranked matchmaking and rooms

`apps/api/src/rooms/ranked-rooms.model.test.ts` explores every order of steps three players can
take (join or leave ranked, create, join or leave a room, disconnect, reconnect, the grace
ending, the pairing tick, a match found or failing, a ranked match ending) and checks four rules
in every state it reaches. It drives the real `MatchmakingService` and `RoomsService`. Only the
gateway's handlers are restated, as steps split where the real handler `await`s.

## The rules, and the harm when one breaks

| Rule                                                                    | Harm                                                                        |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| a player is in one room at most, and that room lists them once          | a player plays two matches, or a room shows a ghost                         |
| a queued player is in no room                                           | a player in a room is still shown as queued, and is matched once they leave |
| a queued player who went offline leaves the queue when their grace ends | a gone player stays in the queue and its count forever                      |
| with no match starting, any two queued players who can play are paired  | players wait in the queue and are never matched (the bug fixed in #286)     |

## Run it

```bash
npm run test -w api -- src/rooms/ranked-rooms.model.test.ts
```

It runs with the API tests and needs no database: depth 14, a few seconds. Before you merge a
change to the covered code, run it deeper:

```bash
RANKED_MODEL_DEPTH=22 npm run test -w api -- src/rooms/ranked-rooms.model.test.ts
```

Depth 22 took about a minute and reached 268,211 states when this was written. The count grows
with the state a step can leave behind, so measure it yourself rather than trusting that number.
Every four levels of depth multiply it, and `RANKED_MODEL_DEPTH=Infinity` does not finish: the
space is finite, but the run fills the heap and dies before it closes. Use the deepest run that
fits your patience and say which depth you ran.

## Read a failure

A failing rule prints the shortest list of steps that breaks it, such as
`1. joinRanked ann / 2. createRoom ann / 3. ratingLoaded ann`. Replay those steps against the real
code before deciding:

- **The code breaks the rule:** a real bug. Report it with the steps in the gateway's words. Never
  weaken a rule or remove a step to make the check pass.
- **The restated gateway no longer matches `rooms.gateway.ts`:** a modeling error. Fix `World.apply`
  so each step does what the handler does between two `await`s, then run again.

A real bug gets a fix and a socket test in `sockets.test.ts` that fails without the fix, since the
checker only restates the gateway and can't fail when the gateway changes. Then make `World.apply`
do what the fixed handler does.

## Bugs it found

Both came from the `await this.ranked.rating(...)` in `joinRanked` sitting between its room check
and `matchmaking.join`, so the handler decided on state it had read before the await. Both are
fixed by loading the rating first and reading the room and the connection once, after it.

1. **Queued while in a room.** Ann joined ranked and created a room before her rating loaded, and
   was queued inside it.
2. **Queued while offline, forever.** Ann joined ranked and disconnected before her rating loaded.
   `handleDisconnect` saw no room and no queue entry, so it started no grace timer, and the rating
   then queued her with nothing to remove her.

## What it covers

| Code                                                                                                             | Covered as |
| ---------------------------------------------------------------------------------------------------------------- | ---------- |
| `matchmaking.service.ts`: `startJoining`, `join`, `leave`, `has`, `match`, `claim`, `release`                    | real code  |
| `rooms.service.ts`: `roomFor`, `adminRooms`, `create`, `createRanked`, `join`, `leave`, `setConnected`, `finish` | real code  |
| `rooms.gateway.ts`: `joinRanked`, `leaveRanked`, `create` and `join` through `switchRoom`, `leave`               | restated   |
| `rooms.gateway.ts`: `handleDisconnect`, the grace timer, `handleConnection`                                      | restated   |
| `rooms.gateway.ts`: `matchmake`, `startRanked`, `canStartRanked`                                                 | restated   |

`reconnect` is one step because `handleConnection` makes every change it makes before its first
`await`: it stops the grace timer and marks the player connected, then joins its channels. Split
the step in two if it ever reads or writes that state after an `await` again.

Not covered:

- the match bookkeeping in `leaveRoom` (`MatchService`, `seriesLeft`); the model only ends a
  playing room the leaver was in, as `seriesOver` does,
- kicks, host hand-over, private rooms, `room:start` and `room:end`, so a standard room never
  plays,
- more than one socket per player: `offline` is one bit, so `handleDisconnect`'s early return
  while another tab is still connected is never taken,
- two `ranked:join` in flight for one player at once: `loadingRating` is a set, so the two
  ratings resolve as one step, and `join` never takes its already-queued path,
- guests, more than three players or two seats, ratings (every player rates 1500, so any two may
  pair), and timing beyond the order of steps.

Three players also mean `pairQueue` yields at most one pair per tick, so `starting` never holds
two. The checker therefore says nothing about `match` skipping marked players or about `claim`
checking that both players are still marked with this exact pair: those guard two pairs formed in
one tick and two `matchmake()` runs overlapping, neither of which three players can produce. Both
guards must stay.

## Keep it in step

The checker describes the covered code as of the last commit that touched the model itself, which
is what a squash merge leaves behind:

```bash
git log -1 --format=%h -- apps/api/src/rooms/ranked-rooms.model.test.ts
```

When the covered code changes, compare each restated step in `World.apply` with its handler, update
the step, and rerun deep. To see what changed since the model was last touched, diff the covered
files against that commit:

```bash
git diff "$(git log -1 --format=%h -- apps/api/src/rooms/ranked-rooms.model.test.ts)" -- apps/api/src/rooms/matchmaking.service.ts apps/api/src/rooms/rooms.service.ts apps/api/src/rooms/rooms.gateway.ts
```
