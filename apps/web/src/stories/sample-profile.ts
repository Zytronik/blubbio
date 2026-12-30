import {
  SOLO_FINISH,
  type DatedValue,
  type PlayTotals,
  type ProfileGame,
  type ProfileGamesPage,
  type ProfileStats,
  type RankedStats,
  type SoloStats,
} from '@blubbio/shared';
import { SPRINT_RESULT, STANDING, minutesAgo } from './sample-data';

const BEST_RUN_AT = minutesAgo(40);

const GAME: ProfileGame = {
  id: 'game-1',
  mode: 'sprint',
  status: 'won',
  duration: 31_420,
  stats: SPRINT_RESULT.summary.stats,
  headStart: 0,
  playedAt: BEST_RUN_AT,
  opponents: [],
  score: [1],
  hasReplay: true,
  ratingChange: null,
};

export const SPRINT_GAMES: ProfileGamesPage = {
  games: [
    { ...GAME, id: 'game-4', duration: 33_900, playedAt: minutesAgo(12) },
    GAME,
    { ...GAME, id: 'game-3', status: 'lost', duration: 12_000, playedAt: minutesAgo(50) },
    ...Array.from({ length: 17 }, (_, index) => ({
      ...GAME,
      id: `game-${index + 10}`,
      duration: 35_000 + index * 731,
      playedAt: minutesAgo(60 * 24 * (index + 1)),
      hasReplay: index !== 2,
    })),
  ],
  hasMore: true,
};

export const HIGHSCORE_GAMES: ProfileGamesPage = {
  games: SPRINT_GAMES.games.map((game, index) => ({
    ...game,
    mode: 'highscore',
    status: SOLO_FINISH.highscore,
    stats: { ...game.stats, score: 128_400 - index * 4_310, level: 12 },
  })),
  hasMore: true,
};
export const SURVIVAL_GAMES: ProfileGamesPage = {
  games: SPRINT_GAMES.games.map((game, index) => ({
    ...game,
    mode: 'survival',
    status: SOLO_FINISH.survival,
    duration: 754_000 - index * 21_400,
    stats: { ...game.stats, level: 9 },
  })),
  hasMore: true,
};

const MATCH: ProfileGame = {
  ...GAME,
  id: 'match-1',
  mode: 'versus',
  playedAt: minutesAgo(20),
  opponents: [{ username: 'bubblequeen', registered: true }],
  score: [3, 1],
  ratingChange: 18,
};

export const RANKED_GAMES: ProfileGamesPage = {
  games: [
    MATCH,
    {
      ...MATCH,
      id: 'match-2',
      status: 'lost',
      score: [2, 3],
      ratingChange: -14,
      playedAt: minutesAgo(60 * 5),
      opponents: [{ username: 'Smack', registered: true }],
    },
    {
      ...MATCH,
      id: 'match-3',
      score: [],
      hasReplay: false,
      playedAt: minutesAgo(60 * 24 * 2),
      opponents: [{ username: 'Deleted player', registered: false }],
    },
    { ...MATCH, id: 'match-4', score: [3, 0], playedAt: minutesAgo(60 * 24 * 3) },
    { ...MATCH, id: 'match-5', score: [3, 2], playedAt: minutesAgo(60 * 24 * 4) },
  ],
  hasMore: false,
};

const RATINGS_AFTER = [1512, 1494, 1508, 1490, 1472];

const SPRINT_TOTALS: PlayTotals = {
  games: 212,
  playtimeMs: 14_400_000,
  shots: 9_840,
  cleared: 21_200,
  wallBounces: 1_904,
  perfectClears: 3,
  maxCombo: 9,
  largestClear: 14,
  attack: 0,
};

const VERSUS_TOTALS: PlayTotals = {
  ...SPRINT_TOTALS,
  games: 38,
  playtimeMs: 5_400_000,
  attack: 1_420,
};

const NO_TOTALS: PlayTotals = {
  games: 0,
  playtimeMs: 0,
  shots: 0,
  cleared: 0,
  wallBounces: 0,
  perfectClears: 0,
  maxCombo: 0,
  largestClear: 0,
  attack: 0,
};

export function overDays(
  ...values: readonly (readonly [daysAgo: number, value: number])[]
): DatedValue[] {
  return values.map(([daysAgo, value]) => ({ at: minutesAgo(daysAgo * 24 * 60), value }));
}

export const NO_RUNS: SoloStats = {
  season: 2,
  totals: NO_TOTALS,
  best: null,
  average: null,
  records: [],
};

export const SPRINT_STATS: SoloStats = {
  season: 2,
  totals: SPRINT_TOTALS,
  best: {
    result: 31_420,
    globalPlace: 4,
    nationalPlace: 1,
    country: 'CH',
    players: 1_284,
    nationalPlayers: 61,
    achievedAt: BEST_RUN_AT,
    replayGameId: 'game-1',
    stats: { ...SPRINT_RESULT.summary.stats, shotsPerSecond: 3.06, maxCombo: 8 },
  },
  average: 41_870,
  records: overDays(
    [25, 48_100],
    [24, 44_020],
    [19, 39_400],
    [11, 36_050],
    [5, 33_900],
    [0.03, 31_420],
  ),
};

export const FIRST_SEASON_STATS: SoloStats = {
  ...SPRINT_STATS,
  season: 1,
  best: { ...SPRINT_STATS.best!, result: 52_310, globalPlace: 31, nationalPlace: 6 },
  average: 58_900,
  records: overDays([39, 64_100], [37, 61_020], [33, 52_310]),
};

export const RANKED_STATS: RankedStats = {
  standing: STANDING,
  totals: VERSUS_TOTALS,
  players: 1_066,
  nationalPlayers: 58,
  ratings: [
    ...overDays(
      [30, 1398],
      [29.9, 1421],
      [29.8, 1407],
      [26, 1440],
      [25.9, 1466],
      [18, 1451],
      [17.9, 1489],
      [9, 1530],
      [8.9, 1518],
      [5, 1454],
    ),
    ...RANKED_GAMES.games
      .map(({ playedAt }, index) => ({ at: playedAt, value: RATINGS_AFTER[index]! }))
      .toReversed(),
  ],
  places: overDays(
    [26, 402],
    [21, 371],
    [18, 388],
    [17, 264],
    [12, 279],
    [9, 198],
    [6, 207],
    [3, 221],
    [2.9, 214],
  ),
  highest: 1530,
  leader: 2412,
  streak: 1,
};

export const PROFILE_STATS: ProfileStats = {
  country: 'CH',
  totals: { ...SPRINT_TOTALS, games: 712, playtimeMs: 97_200_000 },
  solo: {
    sprint: SPRINT_STATS,
    highscore: {
      ...SPRINT_STATS,
      best: { ...SPRINT_STATS.best!, result: 128_400, globalPlace: 1_217, nationalPlace: 103 },
      average: 84_300,
      records: overDays([25, 61_000], [20, 74_200], [12, 98_400], [2, 128_400]),
    },
    survival: NO_RUNS,
  },
  ranked: RANKED_STATS,
};

export const NEW_PLAYER_STATS: ProfileStats = {
  country: null,
  totals: NO_TOTALS,
  solo: { sprint: NO_RUNS, highscore: NO_RUNS, survival: NO_RUNS },
  ranked: {
    standing: null,
    totals: NO_TOTALS,
    players: 1_066,
    nationalPlayers: null,
    ratings: [],
    places: [],
    highest: null,
    leader: 2412,
    streak: 0,
  },
};
