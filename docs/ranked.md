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
ladder applies instead (normal spread around 1500, σ 300). Players only ever see a rank as its
Greek letter on its planet (`<app-rank-badge>`): rock, moon, earth, ringed planet, sun, supernova,
black hole, galaxy, each stronger for the capital, which is the higher rank. The planets are pictures
(`public/images/ranks/<id>.svg`), so a browser draws their glow once and only moves it. In every file
the body's radius is a quarter of the width. The letters are our own drawings (`rank-letters.ts`), the
same light color with the same dark border on every rank: in each, one piece is a bubble. The middle
of what is drawn is at 0, 0, whatever the letter's height, so it sits in the middle of its planet.

| Id        | Letter | Top % | Fixed ladder from |
| --------- | ------ | ----- | ----------------- |
| `p_plus`  | Π      | 1     | 2200              |
| `p_minus` | π      | 5     | 1990              |
| `w_plus`  | Ω      | 11    | 1870              |
| `w_minus` | ω      | 17    | 1790              |
| `s_plus`  | Σ      | 23    | 1720              |
| `s_minus` | σ      | 30    | 1660              |
| `a_plus`  | Α      | 38    | 1590              |
| `a_minus` | α      | 46    | 1530              |
| `b_plus`  | Β      | 54    | 1470              |
| `b_minus` | β      | 62    | 1410              |
| `c_plus`  | Γ      | 70    | 1340              |
| `c_minus` | γ      | 78    | 1270              |
| `d_plus`  | Δ      | 84    | 1200              |
| `d_minus` | δ      | 90    | 1120              |
| `e_plus`  | Ε      | 95    | 1010              |
| `e_minus` | ε      | 100   | 0                 |

Average BPS (bubbles shot per second) and APM (attack sent per minute) are counted from the saved ranked
games, longer matches weighing more (`RankedService.paces`), so they need no columns of their own.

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
