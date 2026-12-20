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

It runs with the API tests and needs no database: depth 14, about 2 s. Before you merge a change to
the covered code, run the whole state space once (about 3 to 4 min; 1,151,584 states as written):

```bash
RANKED_MODEL_DEPTH=Infinity npm run test -w api -- src/rooms/ranked-rooms.model.test.ts
```

## Read a failure

A failing rule prints the shortest list of steps that breaks it, such as
`1. joinRanked ann / 2. createRoom ann / 3. ratingLoaded ann`. Replay those steps against the real
code before deciding:

- **The code breaks the rule:** a real bug. Report it with the steps in the gateway's words. Never
  weaken a rule or remove a step to make the check pass.
- **The restated gateway no longer matches `rooms.gateway.ts`:** a modeling error. Fix `World.apply`
  so each step does what the handler does between two `await`s, then run again.

The test explores twice. `asWritten` must find exactly the paths in `KNOWN_FINDINGS`. `racesClosed`
is the same gateway with those races closed, and must break nothing, so a new bug can't hide behind
a known one. When a fix removes a known finding, the `asWritten` test fails: delete its entry from
`KNOWN_FINDINGS`, and delete the `racesClosed` branch in `ratingLoaded` once no finding is left.

## Known findings (as of the sync commit)

Both come from the `await this.ranked.rating(...)` in `joinRanked`, between its room check and
`matchmaking.join`:

1. **Queued while in a room.** Ann joins ranked, creates a room before her rating loads, and is
   queued inside it: `switchRoom` had nothing to take off the queue yet.
2. **Queued while offline, forever.** Ann joins ranked and disconnects before her rating loads.
   `handleDisconnect` sees no room and no queue entry, so it starts no grace timer; the rating
   then queues her with nothing to remove her.

## What it covers

| Code                                                                                               | Covered as |
| -------------------------------------------------------------------------------------------------- | ---------- |
| `matchmaking.service.ts`: `join`, `leave`, `has`, `match`, `claim`, `release`                      | real code  |
| `rooms.service.ts`: `roomFor`, `create`, `createRanked`, `join`, `leave`, `setConnected`, `finish` | real code  |
| `rooms.gateway.ts`: `joinRanked`, `leaveRanked`, `create` and `join` through `switchRoom`, `leave` | restated   |
| `rooms.gateway.ts`: `handleDisconnect`, the grace timer, `handleConnection`                        | restated   |
| `rooms.gateway.ts`: `matchmake`, `startRanked`, `canStartRanked`                                   | restated   |

Not covered: the match and series bookkeeping in `leaveRoom` (`MatchService`, `seriesLeft`),
kicks, host hand-over, private rooms, more than three players or two seats, ratings (every
player rates 1500, so any two may pair), and timing beyond the order of steps.

The checker also showed that `match` skipping marked players and `claim` checking that both
players are still marked with this exact pair are backups: with both removed, no rule breaks,
because `startRanked` checks `canStartRanked` again before it claims.

## Keep it in step

Sync commit: `c8fc46ac`. The verification describes the covered code at this commit.

When the covered code changes, compare each restated step in `World.apply` with its handler, update
the step, rerun the whole state space, and only then move the sync commit to the commit you checked.
To see what changed since, run:

```bash
git diff c8fc46ac -- apps/api/src/rooms/matchmaking.service.ts apps/api/src/rooms/rooms.service.ts apps/api/src/rooms/rooms.gateway.ts
```
