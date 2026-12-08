# Ranked

The values live in `packages/shared/src/ranked.ts` and `glicko.ts`.

## Rating (Glicko-2)

| Value                 |                                                                             |                      |
| --------------------- | --------------------------------------------------------------------------- | -------------------- |
| New player            | 1500 ±350, volatility 0.06                                                  | `NEW_RATING`         |
| τ (volatility change) | 0.5                                                                         | `TAU`                |
| Rating period         | one match; ratings move after every match                                   | `rate`               |
| Away                  | each whole day without a match grows the deviation by one period, up to 350 | `idle`               |
| Unranked              | deviation ≥ 200: new players and those away long enough                     | `UNRANKED_DEVIATION` |

A settled player at ±50 needs about 345 days away to become unranked again.

## Ranks

16 ranks by the share of ranked players a player beats, as in v1. Each rank starts at the
rating of the player at its share. Below 20 ranked players (`MIN_LADDER_PLAYERS`), the fixed
ladder applies instead (normal spread around 1500, σ 300).

| Rank | Letter | Top % | Fixed ladder from |
| ---- | ------ | ----- | ----------------- |
| P+   | Π      | 1     | 2200              |
| P-   | π      | 5     | 1990              |
| W+   | Ω      | 11    | 1870              |
| W-   | ω      | 17    | 1790              |
| S+   | Σ      | 23    | 1720              |
| S-   | σ      | 30    | 1660              |
| A+   | Α      | 38    | 1590              |
| A-   | α      | 46    | 1530              |
| B+   | Β      | 54    | 1470              |
| B-   | β      | 62    | 1410              |
| C+   | Γ      | 70    | 1340              |
| C-   | γ      | 78    | 1270              |
| D+   | Δ      | 84    | 1200              |
| D-   | δ      | 90    | 1120              |
| E+   | Ε      | 95    | 1010              |
| E-   | ε      | 100   | 0                 |

Unranked players have no rank of their own, no place and stay off the leaderboard. Those who
were ranked before (`wasRanked`) see where they're probably at; new players see no rank at all.
The ladder is worked out again after every result and at least once an hour.

## Matchmaking

| Value       |                                                                       |                   |
| ----------- | --------------------------------------------------------------------- | ----------------- |
| Pairing     | every 1 s, the longest waiting first, with the closest rating allowed | `pairQueue`       |
| Allowed gap | 100 + 15 per second waited (the larger of the two players')           | `allowedGap`      |
| Offline     | skipped; out of the queue after the 15 s reconnect grace              |                   |
| VS screen   | 5 s before the first round                                            | `VS_SCREEN_MS`    |
| Match       | first to 3 round wins, versus' settings                               | `RANKED_FIRST_TO` |
| Leaving     | loses the match, also during the VS screen                            |                   |

## Leaderboard

Top 50 (`RANKED_LEADERBOARD_SIZE`), global or national, ranked and not banned players only.
