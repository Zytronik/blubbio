import {
  DEFAULT_HANDLING,
  DEFAULT_SCORE,
  GAME_RULES_VERSION,
  type GameSettings,
  type Level,
  NO_OPTIONS,
  type PlayerInput,
  SPRINT_SETTINGS,
  VERSUS_SETTINGS,
  boardReplays,
  createGame,
  step,
} from '@blubbio/game';
import { type Passkey, type PlayedRound, recordMatch, replayFile } from '@blubbio/shared';
import type {
  Account,
  ChannelStats,
  FeatureRequest,
  FriendsOverview,
  NewsItem,
  NoticesOverview,
  PlayerCard,
  ModeSettings,
  Season,
  MatchRecord,
  MatchSnapshot,
  ProfileGamesPage,
  AdminRoom,
  AdminUserPage,
  AuthSession,
  LiveSolo,
  ProfileRecords,
  PublicProfile,
  RankedGame,
  RankedLeaderboardEntry,
  RankedMatchFound,
  RankedPlayer,
  RankedStanding,
  Role,
  Room,
  RoomSummary,
  RunningGame,
  SoloLeaderboard,
  SoloLeaderboardEntry,
} from '@blubbio/shared';
import type { DevtoolsBoard, SharedGame } from '../app/core/devtools/devtools-link';
import type { GameResult } from '../app/core/game/game-result';
import type { LoadedReplay } from '../app/core/replays/replays-api.service';
import { sampleImage } from './sample-image';

export const SESSIONS: Readonly<Record<Role, AuthSession>> = {
  user: {
    accessToken: 'story',
    user: { id: 'user-1', username: 'Zytronik', role: 'user', country: 'CH' },
  },
  guest: {
    accessToken: 'story',
    user: { id: 'guest-1', username: 'Guest-x7k2pq', role: 'guest', country: 'CH' },
  },
  admin: {
    accessToken: 'story',
    user: { id: 'user-1', username: 'Zytronik', role: 'admin', country: 'CH' },
  },
};

export const LONG_NAMED_ADMIN = {
  ...SESSIONS.admin,
  user: { ...SESSIONS.admin.user, username: 'WWWWWWWWWWWWWWW' },
};

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

export const PROFILE: PublicProfile = {
  username: 'Zytronik',
  avatarUrl: sampleImage(96, 96, '#0ca789', '#812151'),
  bannerUrl: sampleImage(1920, 170, '#812151', '#0ca789'),
  joinedAt: '2026-12-01T10:00:00Z',
  ranked: null,
};

export const PROFILE_RECORDS: ProfileRecords = {
  bests: {
    sprint: { result: 31_420, globalPlace: 4, nationalPlace: 1 },
    highscore: { result: 128_400, globalPlace: 1_217, nationalPlace: 103 },
    survival: { result: 754_000, globalPlace: 2, nationalPlace: 1 },
  },
  playtimeMs: 151_200_000,
  country: 'CH',
};

export const ACCOUNT: Account = {
  id: 'user-1',
  username: 'Zytronik',
  email: null,
  createdAt: '2026-12-01T10:00:00Z',
  avatarUrl: PROFILE.avatarUrl,
  bannerUrl: PROFILE.bannerUrl,
};

function sprint(
  rank: number,
  username: string,
  time: number,
  avatarUrl: string | null = null,
  replayGameId: string | null = `game-${rank}`,
): SoloLeaderboardEntry {
  return {
    rank,
    username,
    avatarUrl,
    result: time,
    shotsPerSecond: Math.round(10_000_000 / time) / 100,
    maxCombo: 4,
    bubblesCleared: 100,
    headStart: 0,
    achievedAt: '2026-12-02T18:00:00Z',
    replayGameId,
  };
}

function highscore(rank: number, username: string, points: number): SoloLeaderboardEntry {
  return {
    ...sprint(rank, username, 40_000),
    result: points,
    maxCombo: Math.max(3, 14 - rank),
    bubblesCleared: Math.max(60, 312 - rank * 14),
  };
}

function survival(rank: number, username: string, survived: number): SoloLeaderboardEntry {
  return { ...sprint(rank, username, 40_000), result: survived, shotsPerSecond: 1.6 };
}

export const LEADERBOARD: SoloLeaderboard = {
  entries: [
    sprint(1, 'simitomorrow', 38_412),
    sprint(2, 'Zytronik', 41_087, PROFILE.avatarUrl),
    sprint(3, 'bubblequeen', 45_930),
    sprint(4, 'popcorn', 52_301, null, null),
  ],
  you: null,
};

export const LEADERBOARD_WITH_YOU: SoloLeaderboard = {
  entries: LEADERBOARD.entries.filter((entry) => entry.username !== 'Zytronik'),
  you: sprint(87, 'Zytronik', 71_560),
};

export const NO_SPRINTS: SoloLeaderboard = { entries: [], you: null };

export const HIGHSCORE_LEADERBOARD: SoloLeaderboard = {
  entries: [
    highscore(1, 'Zytronik', 48_210),
    highscore(2, 'simitomorrow', 41_930),
    highscore(3, 'bubblequeen', 30_455),
    highscore(4, 'popcorn', 12_880),
  ],
  you: null,
};

export const ROOMS: RoomSummary[] = [
  {
    id: 'K4T9QZ',
    name: "simitomorrow's room",
    hostName: 'simitomorrow',
    players: 1,
    maxPlayers: 2,
    status: 'waiting',
  },
  {
    id: 'P2M7XA',
    name: 'Sprint practice',
    hostName: 'Guest-a8b3cd',
    players: 2,
    maxPlayers: 2,
    status: 'waiting',
  },
  {
    id: 'Z9R4WE',
    name: 'Finals',
    hostName: 'bubblequeen',
    players: 2,
    maxPlayers: 2,
    status: 'playing',
  },
];

export const ROOM: Room = {
  id: 'K4T9QZ',
  settings: { name: "Zytronik's room", maxPlayers: 8, isPrivate: false, firstTo: 3 },
  game: { mode: 'standard', settings: VERSUS_SETTINGS },
  hostId: SESSIONS.user.user.id,
  players: [
    {
      id: SESSIONS.user.user.id,
      username: 'Zytronik',
      isGuest: false,
      connected: true,
      reconnectBy: null,
      handling: DEFAULT_HANDLING,
      playing: true,
      ready: true,
    },
    {
      id: 'guest-2',
      username: 'Guest-a8b3cd',
      isGuest: true,
      connected: false,
      reconnectBy: null,
      handling: DEFAULT_HANDLING,
      playing: true,
      ready: false,
    },
    {
      id: 'user-5',
      username: 'popcorn',
      isGuest: false,
      connected: true,
      reconnectBy: null,
      handling: DEFAULT_HANDLING,
      playing: false,
      ready: false,
    },
  ],
  status: 'waiting',
  ranked: false,
  season: null,
  series: null,
};

export const MATCH_SNAPSHOT: MatchSnapshot = {
  start: {
    rulesVersion: GAME_RULES_VERSION,
    settings: VERSUS_SETTINGS,
    seed: 7,
    playerIds: [SESSIONS.user.user.id, 'guest-2'],
    handlings: [DEFAULT_HANDLING, DEFAULT_HANDLING],
    startsAt: -30_000,
  },
  inputs: [
    { seat: 0, input: { t: 400, type: 'shoot' } },
    { seat: 1, input: { t: 600, type: 'press', control: 'left' } },
    { seat: 1, input: { t: 900, type: 'release', control: 'left' } },
    { seat: 1, input: { t: 1000, type: 'shoot' } },
    { seat: 0, input: { t: 1200, type: 'press', control: 'right' } },
    { seat: 0, input: { t: 1500, type: 'release', control: 'right' } },
    { seat: 0, input: { t: 1600, type: 'shoot' } },
    { seat: 1, input: { t: 1800, type: 'shoot' } },
  ],
};

export const MATCH_RECORD: MatchRecord = recordMatch({
  ...MATCH_SNAPSHOT.start,
  inputs: MATCH_SNAPSHOT.inputs,
  duration: 30_000,
});

export const SPRINT_RESULT: GameResult = {
  mode: 'sprint',
  settingsId: 2,
  seasonId: 2,
  options: NO_OPTIONS,
  replay: {
    rulesVersion: GAME_RULES_VERSION,
    settings: SPRINT_SETTINGS,
    handling: DEFAULT_HANDLING,
    seed: 1,
    inputs: [],
    duration: 41_087,
  },
  summary: {
    status: 'won',
    duration: 41_087,
    stats: {
      shots: 96,
      cleared: 112,
      dropped: 31,
      wallBounceClears: 9,
      perfectClears: 1,
      maxCombo: 6,
      attack: 0,
      garbageReceived: 0,
      shotsPerSecond: 2.34,
      wallBounces: 27,
      largestClear: 11,
      clears: { three: 18, four: 7, fiveOrMore: 4 },
      bounceClears: { three: 5, four: 3, fiveOrMore: 1 },
      score: 0,
      level: 1,
    },
  },
};

export const RUNNING_GAMES: RunningGame[] = [
  {
    player: { id: 'user-2', username: 'simitomorrow', isGuest: false },
    mode: 'sprint',
    startedAt: minutesAgo(0.4),
  },
  {
    player: { id: 'guest-3', username: 'Guest-q1w2e3', isGuest: true },
    mode: 'sprint',
    startedAt: minutesAgo(1.2),
  },
  {
    player: { id: 'user-4', username: 'popcorn', isGuest: false },
    mode: 'highscore',
    startedAt: minutesAgo(0.9),
  },
  {
    player: { id: 'user-3', username: 'bubblequeen', isGuest: false },
    mode: 'survival',
    startedAt: minutesAgo(2.5),
  },
];

export const ADMIN_ROOMS: AdminRoom[] = [
  { ...ROOM, createdAt: minutesAgo(12), gameStartedAt: null, kicked: 0 },
  {
    id: 'X8V2LM',
    settings: { name: 'Secret finals', maxPlayers: 4, isPrivate: true, firstTo: 3 },
    game: { mode: 'sprint', settings: SPRINT_SETTINGS },
    hostId: 'user-3',
    players: [
      {
        id: 'user-3',
        username: 'bubblequeen',
        isGuest: false,
        connected: true,
        reconnectBy: null,
        handling: DEFAULT_HANDLING,
        playing: true,
        ready: false,
      },
      {
        id: 'user-4',
        username: 'popcorn',
        isGuest: false,
        connected: true,
        reconnectBy: null,
        handling: DEFAULT_HANDLING,
        playing: true,
        ready: false,
      },
    ],
    status: 'playing',
    ranked: false,
    season: null,
    series: { playerIds: ['user-3', 'user-4'], wins: [1, 2], round: 4 },
    createdAt: minutesAgo(25),
    gameStartedAt: minutesAgo(3),
    kicked: 1,
  },
  {
    id: 'R4NK3D',
    settings: { name: 'Ranked match', maxPlayers: 2, isPrivate: true, firstTo: 3 },
    game: { mode: 'standard', settings: VERSUS_SETTINGS },
    hostId: 'user-1',
    players: [
      {
        id: 'user-1',
        username: 'Zytronik',
        isGuest: false,
        connected: true,
        reconnectBy: null,
        handling: DEFAULT_HANDLING,
        playing: true,
        ready: true,
      },
      {
        id: 'user-3',
        username: 'bubblequeen',
        isGuest: false,
        connected: true,
        reconnectBy: null,
        handling: DEFAULT_HANDLING,
        playing: true,
        ready: true,
      },
    ],
    status: 'playing',
    ranked: true,
    season: 75,
    series: { playerIds: ['user-1', 'user-3'], wins: [2, 1], round: 4 },
    createdAt: minutesAgo(6),
    gameStartedAt: minutesAgo(1),
    kicked: 0,
  },
];

export const ADMIN_USERS: AdminUserPage = {
  total: 3,
  users: [
    {
      id: 'user-1',
      username: 'Zytronik',
      email: null,
      role: 'admin',
      country: 'CH',
      createdAt: '2026-12-01T10:00:00Z',
      bannedAt: null,
    },
    {
      id: 'user-2',
      username: 'simitomorrow',
      email: 'simi@example.com',
      role: 'user',
      country: 'CH',
      createdAt: '2026-12-02T08:30:00Z',
      bannedAt: null,
    },
    {
      id: 'user-5',
      username: 'griefer',
      email: null,
      role: 'user',
      country: 'DE',
      createdAt: '2026-12-03T21:12:00Z',
      bannedAt: '2026-12-04T09:00:00Z',
    },
  ],
};

function sampleInputs(seconds: number, offset: number): PlayerInput[] {
  return Array.from({ length: seconds * 2 }, (_, i): PlayerInput[] => {
    const t = offset + i * 500;
    const control = i % 2 === 0 ? 'left' : 'right';
    return [
      { t, type: 'press', control },
      { t: t + 120 + (i % 3) * 40, type: 'release', control },
      { t: t + 300, type: 'shoot' },
    ];
  }).flat();
}

export const SPRINT_REPLAY: LoadedReplay = {
  file: replayFile(
    'sprint',
    '2026-12-03T19:42:00Z',
    [{ username: 'Zytronik', registered: true }],
    [
      {
        boards: [
          {
            rulesVersion: GAME_RULES_VERSION,
            settings: SPRINT_SETTINGS,
            handling: DEFAULT_HANDLING,
            seed: 3,
            inputs: sampleInputs(40, 200),
            duration: 41_000,
          },
        ],
        winner: 0,
      },
    ],
  ),
  seat: 0,
  gameId: 'game-1',
};

function versusRound(seed: number, offset: number, winner: number | null): PlayedRound {
  const inputs = [sampleInputs(30, 100 + offset), sampleInputs(30, 350)]
    .flatMap((shots, seat) => shots.map((input) => ({ seat, input })))
    .toSorted((a, b) => a.input.t - b.input.t || a.seat - b.seat);
  const boards = boardReplays({
    rulesVersion: GAME_RULES_VERSION,
    settings: VERSUS_SETTINGS,
    handlings: [DEFAULT_HANDLING, DEFAULT_HANDLING],
    seed,
    inputs,
    duration: 31_000,
  });
  return { boards, winner };
}

const VERSUS_PLAYERS = [
  { username: 'Zytronik', registered: true },
  { username: 'Guest-a8b3cd', registered: false },
];

export const VERSUS_REPLAY: LoadedReplay = {
  file: replayFile('versus', '2026-12-03T20:05:00Z', VERSUS_PLAYERS, [versusRound(11, 0, 1)]),
  seat: 0,
  gameId: 'game-2',
};

export const VERSUS_MATCH_REPLAY: LoadedReplay = {
  file: replayFile('versus', '2026-12-03T20:15:00Z', VERSUS_PLAYERS, [
    versusRound(11, 0, 0),
    versusRound(12, 50, 1),
    versusRound(13, 100, 0),
    versusRound(14, 150, 0),
  ]),
  seat: 0,
  gameId: 'game-3',
};

export const PROFILE_GAMES: ProfileGamesPage = {
  games: [
    {
      id: 'game-2',
      mode: 'versus',
      status: 'lost',
      duration: 31_000,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 0,
      playedAt: minutesAgo(12),
      opponents: [{ username: 'Guest-a8b3cd', registered: false }],
      score: [0, 1],
      hasReplay: true,
    },
    {
      id: 'game-3',
      mode: 'versus',
      status: 'won',
      duration: 124_000,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 0,
      playedAt: minutesAgo(20),
      opponents: [{ username: 'Guest-a8b3cd', registered: false }],
      score: [3, 1],
      hasReplay: true,
    },
    {
      id: 'game-4',
      mode: 'versus',
      status: 'ended',
      duration: 62_000,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 0,
      playedAt: minutesAgo(30),
      opponents: [{ username: 'Smack', registered: true }],
      score: [1, 1],
      hasReplay: true,
    },
    {
      id: 'game-1',
      mode: 'sprint',
      status: 'won',
      duration: 41_087,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 0,
      playedAt: minutesAgo(40),
      opponents: [],
      score: [1],
      hasReplay: true,
    },
    {
      id: 'game-5',
      mode: 'survival',
      status: 'lost',
      duration: 75_000,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 0,
      playedAt: minutesAgo(50),
      opponents: [],
      score: [0],
      hasReplay: true,
    },
    {
      id: 'game-0',
      mode: 'versus',
      status: 'won',
      duration: 95_400,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 0,
      playedAt: minutesAgo(60 * 24 * 2),
      opponents: [{ username: 'Deleted player', registered: false }],
      score: [],
      hasReplay: false,
    },
  ],
  hasMore: true,
};

export const SPRINT_MODE_SETTINGS: ModeSettings = {
  id: 2,
  mode: 'sprint',
  seasonId: 2,
  settings: SPRINT_SETTINGS,
  since: minutesAgo(60 * 24 * 3),
  savedBy: 'Zytronik',
};

export const SPRINT_SEASONS: Season[] = [
  { id: 2, name: 'Season 1', since: SPRINT_MODE_SETTINGS.since, until: null },
  {
    id: 1,
    name: 'Alpha Stage',
    since: minutesAgo(60 * 24 * 40),
    until: SPRINT_MODE_SETTINGS.since,
  },
];

const HIGHSCORE_SETTINGS: GameSettings = {
  ...SPRINT_SETTINGS,
  clearTarget: null,
  timeLimit: 120_000,
  score: DEFAULT_SCORE,
};

export const HIGHSCORE_MODE_SETTINGS: ModeSettings = {
  id: 7,
  mode: 'highscore',
  seasonId: 3,
  settings: HIGHSCORE_SETTINGS,
  since: minutesAgo(60 * 24),
  savedBy: null,
};

export const HIGHSCORE_SEASONS: Season[] = [
  {
    id: HIGHSCORE_MODE_SETTINGS.seasonId,
    name: 'Alpha Stage',
    since: HIGHSCORE_MODE_SETTINGS.since,
    until: null,
  },
];

export const HIGHSCORE_RESULT: GameResult = {
  mode: 'highscore',
  settingsId: HIGHSCORE_MODE_SETTINGS.id,
  seasonId: HIGHSCORE_MODE_SETTINGS.seasonId,
  options: NO_OPTIONS,
  replay: { ...SPRINT_RESULT.replay, settings: HIGHSCORE_SETTINGS, duration: 120_000 },
  summary: {
    ...SPRINT_RESULT.summary,
    duration: 120_000,
    stats: { ...SPRINT_RESULT.summary.stats, score: 41_930, level: 4 },
  },
};

const SURVIVAL_LEVELS: Level[] = [
  8000, 6800, 5780, 4913, 4176, 3550, 3017, 2565, 2180, 1853, 1575, 1339, 1138, 1000,
].map((pushEvery, index) => ({
  from: index * 30_000,
  messiness: index < 2 ? 'clean' : index < 4 ? 'regular' : index < 6 ? 'bad' : 'worst',
  garbageDelay: 1000,
  pushEvery,
  pushRows: index >= 10 ? 3 : index >= 6 ? 2 : 1,
  scoreMultiplier: 100,
  attackMultiplier: 100,
}));

const SURVIVAL_SETTINGS: GameSettings = {
  ...SPRINT_SETTINGS,
  prefillRows: 2,
  prefillMessiness: { copyClean: 0, clean: 100, regular: 0, bad: 0, worst: 0, v1: 0 },
  refillRows: 0,
  clearTarget: null,
  levels: SURVIVAL_LEVELS,
};

export const SURVIVAL_MODE_SETTINGS: ModeSettings = {
  id: 8,
  mode: 'survival',
  seasonId: 4,
  settings: SURVIVAL_SETTINGS,
  since: minutesAgo(60 * 24),
  savedBy: null,
};

export const SURVIVAL_SEASONS: Season[] = [
  {
    id: SURVIVAL_MODE_SETTINGS.seasonId,
    name: 'Alpha Stage',
    since: SURVIVAL_MODE_SETTINGS.since,
    until: null,
  },
];

export const SURVIVAL_LEADERBOARD: SoloLeaderboard = {
  entries: [
    survival(1, 'simitomorrow', 412_350),
    survival(2, 'Zytronik', 301_870),
    survival(3, 'bubblequeen', 254_020),
  ],
  you: null,
};

const DEEP_RUNS: readonly [string, number][] = [
  ['simitomorrow', 412_350],
  ['bubblequeen', 361_870],
  ['gainz', 318_020],
  ['popcorn', 284_440],
  ['TheLongestNameInTheGalaxy', 251_910],
  ['Zytronik', 228_045],
  ['nova', 214_300],
  ['pixel', 201_120],
  ['comet', 187_660],
  ['luna', 171_005],
  ['orbit', 160_480],
  ['quark', 149_990],
  ['dusty', 133_210],
  ['ziggy', 121_075],
];

export const SURVIVAL_FULL_LEADERBOARD: SoloLeaderboard = {
  entries: DEEP_RUNS.map(([username, survived], index) => survival(index + 1, username, survived)),
  you: null,
};

const withoutYou = ({ entries }: SoloLeaderboard): SoloLeaderboardEntry[] =>
  entries
    .filter(({ username }) => username !== 'Zytronik')
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

export const SPRINT_FULL_LEADERBOARD: SoloLeaderboard = {
  entries: DEEP_RUNS.map(([username], index) => sprint(index + 1, username, 38_412 + index * 2350)),
  you: null,
};

export const SPRINT_BELOW_THE_LIST: SoloLeaderboard = {
  entries: withoutYou(SPRINT_FULL_LEADERBOARD),
  you: sprint(87, 'Zytronik', 71_560),
};

export const HIGHSCORE_FULL_LEADERBOARD: SoloLeaderboard = {
  entries: DEEP_RUNS.map(([username], index) =>
    highscore(index + 1, username, 148_210 - index * 11_790),
  ),
  you: null,
};

export const HIGHSCORE_BELOW_THE_LIST: SoloLeaderboard = {
  entries: withoutYou(HIGHSCORE_FULL_LEADERBOARD),
  you: highscore(64, 'Zytronik', 9_340),
};

export const SURVIVAL_BELOW_THE_LIST: SoloLeaderboard = {
  entries: withoutYou(SURVIVAL_FULL_LEADERBOARD),
  you: survival(73, 'Zytronik', 48_300),
};

export const SURVIVAL_TWO_SEASONS: Season[] = [
  ...SURVIVAL_SEASONS,
  {
    id: 2,
    name: 'Preseason',
    since: minutesAgo(60 * 24 * 60),
    until: SURVIVAL_MODE_SETTINGS.since,
  },
];

export const SURVIVAL_RESULT: GameResult = {
  mode: 'survival',
  settingsId: SURVIVAL_MODE_SETTINGS.id,
  seasonId: SURVIVAL_MODE_SETTINGS.seasonId,
  options: NO_OPTIONS,
  replay: { ...SPRINT_RESULT.replay, settings: SURVIVAL_SETTINGS, duration: 154_320 },
  summary: {
    ...SPRINT_RESULT.summary,
    status: 'lost',
    duration: 154_320,
    stats: { ...SPRINT_RESULT.summary.stats, level: 6 },
  },
};

export const ADMIN_GAME_SETTINGS: ModeSettings[] = [
  SPRINT_MODE_SETTINGS,
  HIGHSCORE_MODE_SETTINGS,
  SURVIVAL_MODE_SETTINGS,
  {
    id: 1,
    mode: 'versus',
    seasonId: 5,
    settings: VERSUS_SETTINGS,
    since: minutesAgo(60 * 24 * 40),
    savedBy: null,
  },
];

export const LIVE_SOLO: LiveSolo = {
  player: { id: 'user-2', username: 'simitomorrow', isGuest: false },
  mode: 'sprint',
  settingsId: SPRINT_MODE_SETTINGS.id,
  ...NO_OPTIONS,
  settings: SPRINT_SETTINGS,
  startedAt: minutesAgo(0.4),
  seed: 1,
  handling: DEFAULT_HANDLING,
  t: 4200,
  inputs: [
    { t: 900, type: 'shoot' },
    { t: 1600, type: 'press', control: 'left' },
    { t: 1900, type: 'release', control: 'left' },
    { t: 2300, type: 'shoot' },
    { t: 3400, type: 'shoot' },
  ],
};

export const CHANNEL_STATS: ChannelStats = {
  online: 23,
  playing: 9,
  registeredPlayers: 1284,
  gamesPlayed: 48_211,
  playtimeMs: 1_960 * 3_600_000,
};

export const PLAYERS: PlayerCard[] = [
  { id: 'user-2', username: 'simitomorrow', avatarUrl: null, country: 'CH' },
  {
    id: 'user-3',
    username: 'Gainz',
    avatarUrl: sampleImage(96, 96, '#ffa600', '#0ca789'),
    country: 'DE',
  },
  { id: 'user-4', username: 'bubblequeen', avatarUrl: null, country: 'AT' },
  { id: 'user-5', username: 'nemo', avatarUrl: null, country: null },
  { id: 'user-6', username: 'popcorn', avatarUrl: null, country: 'FR' },
];

const [SIMI, GAINZ, QUEEN, NEMO, POPCORN] = PLAYERS as [
  PlayerCard,
  PlayerCard,
  PlayerCard,
  PlayerCard,
  PlayerCard,
];

export const FRIENDS: FriendsOverview = {
  friends: [
    { ...SIMI, activity: { kind: 'solo', mode: 'sprint' } },
    {
      ...GAINZ,
      activity: { kind: 'room', roomId: 'ROOM42', roomName: "Gainz's room", playing: true },
    },
    { ...QUEEN, activity: { kind: 'menus' } },
    {
      ...NEMO,
      activity: { kind: 'offline', lastOnline: new Date(Date.now() - 3 * 3_600_000).toISOString() },
    },
  ],
  incoming: [POPCORN],
  outgoing: [{ id: 'user-7', username: 'latecomer', avatarUrl: null, country: null }],
};

export const NO_FRIENDS: FriendsOverview = { friends: [], incoming: [], outgoing: [] };

export const NOTICES: NoticesOverview = {
  notices: [
    { kind: 'friend:requested', player: POPCORN, at: minutesAgo(12) },
    { kind: 'friend:accepted', player: SIMI, at: minutesAgo(26 * 60) },
    { kind: 'friend:requested', player: GAINZ, at: minutesAgo(9 * 24 * 60) },
  ],
  readAt: minutesAgo(60),
};

export const NO_NOTICES: NoticesOverview = { notices: [], readAt: minutesAgo(60) };

export const NEWS: NewsItem[] = [
  {
    id: 3,
    username: SIMI.username,
    avatarUrl: null,
    mode: 'sprint',
    rank: 1,
    result: 38_412,
    at: minutesAgo(4),
  },
  {
    id: 2,
    username: GAINZ.username,
    avatarUrl: GAINZ.avatarUrl,
    mode: 'highscore',
    rank: 3,
    result: 182_400,
    at: minutesAgo(95),
  },
  {
    id: 1,
    username: QUEEN.username,
    avatarUrl: null,
    mode: 'survival',
    rank: 7,
    result: 264_000,
    at: minutesAgo(60 * 30),
  },
];

export const STANDING: RankedStanding = {
  rating: 1512,
  deviation: 64,
  unranked: false,
  wasRanked: true,
  rank: 'b_plus',
  rankAt: 1470,
  previous: { rank: 'b_minus', at: 1410 },
  next: { rank: 'a_minus', at: 1530 },
  globalPlace: 214,
  nationalPlace: 12,
  played: 38,
  won: 21,
};

export const UNRANKED_STANDING: RankedStanding = {
  ...STANDING,
  rating: 1688,
  deviation: 241,
  unranked: true,
  rank: 's_minus',
  rankAt: 1660,
  previous: { rank: 'a_plus', at: 1590 },
  next: { rank: 's_plus', at: 1720 },
  globalPlace: null,
  nationalPlace: null,
  played: 2,
  won: 2,
  wasRanked: false,
};

export const RETURNING_STANDING: RankedStanding = {
  ...UNRANKED_STANDING,
  rating: 1540,
  deviation: 203,
  rank: 'a_minus',
  rankAt: 1530,
  previous: { rank: 'b_plus', at: 1470 },
  next: { rank: 'a_plus', at: 1590 },
  played: 57,
  won: 30,
  wasRanked: true,
};

export const TOP_STANDING: RankedStanding = {
  ...STANDING,
  rating: 2286,
  deviation: 52,
  rank: 'p_plus',
  rankAt: 2200,
  previous: { rank: 'p_minus', at: 1990 },
  next: null,
  globalPlace: 1,
  nationalPlace: 1,
  played: 412,
  won: 301,
};

export const RANKED_ME: RankedPlayer = {
  id: SESSIONS.user.user.id,
  username: 'Zytronik',
  avatarUrl: PROFILE.avatarUrl,
  country: 'CH',
  standing: STANDING,
};

export const RANKED_RIVAL: RankedPlayer = {
  ...GAINZ,
  standing: { ...STANDING, rating: 1574, rank: 'a_minus', rankAt: 1530, globalPlace: 160 },
};

export const MATCH_FOUND: RankedMatchFound = {
  roomId: 'R4NK3D',
  players: [RANKED_ME, RANKED_RIVAL],
  firstWinChance: 0.41,
};

export const RANKED_GAMES: RankedGame[] = [
  {
    gameId: 'game-r1',
    opponent: GAINZ,
    won: true,
    score: [2, 1],
    change: 14,
    playedAt: minutesAgo(12),
  },
  {
    gameId: 'game-r2',
    opponent: QUEEN,
    won: false,
    score: [0, 2],
    change: -11,
    playedAt: minutesAgo(40),
  },
  {
    gameId: 'game-r3',
    opponent: null,
    won: true,
    score: [2, 0],
    change: 9,
    playedAt: minutesAgo(60 * 26),
  },
];

export const RANKED_LEADERBOARD: RankedLeaderboardEntry[] = [
  { place: 1, player: QUEEN, rating: 2286, rank: 'p_plus', played: 412, won: 301 },
  { place: 2, player: GAINZ, rating: 2101, rank: 'p_minus', played: 198, won: 120 },
  { place: 3, player: SIMI, rating: 1844, rank: 'w_minus', played: 77, won: 41 },
  { place: 4, player: POPCORN, rating: 1512, rank: 'b_plus', played: 38, won: 21 },
];

export const WIKI_SETTINGS = {
  'GET game-settings/highscore': HIGHSCORE_MODE_SETTINGS,
  'GET game-settings/survival': SURVIVAL_MODE_SETTINGS,
};

function featureRequest(
  id: number,
  title: string,
  change: Partial<FeatureRequest> = {},
): FeatureRequest {
  return {
    id,
    title,
    description: '',
    author: 'Necromantic',
    createdAt: minutesAgo(id * 600),
    status: 'open',
    shippedIn: null,
    votes: 1,
    voted: false,
    ...change,
  };
}

export const FEATURE_REQUESTS: FeatureRequest[] = [
  featureRequest(1, 'Own bubble colors', { status: 'now', votes: 41, author: 'Smack' }),
  featureRequest(2, 'Free-for-all rooms', {
    status: 'planned',
    votes: 67,
    description: 'Up to 8 boards in one match.',
  }),
  featureRequest(3, 'Hear your opponent', { status: 'shipped', shippedIn: '1.31.0', votes: 15 }),
  featureRequest(4, 'Spectator chat in rooms', { status: 'review', votes: 23, voted: true }),
  featureRequest(5, 'Replay seek by round', {
    votes: 18,
    author: 'Smack',
    description: 'Jump to the start of any round.',
  }),
  featureRequest(6, 'Daily challenge seed', { votes: 4, author: 'Zytronik', voted: true }),
  featureRequest(7, 'Mobile controls', { status: 'declined', votes: 9 }),
];

function devtoolsBoard(player: string, seat: number, seed: number): DevtoolsBoard {
  const start = createGame(VERSUS_SETTINGS, DEFAULT_HANDLING, seed);
  const state = step(start, { t: 1200, type: 'garbage', rows: 2 }).state;
  return { player, target: { kind: 'match', roomId: 'room-1', seat }, state };
}

export const DEVTOOLS_MATCH: SharedGame = {
  seenAt: 0,
  id: 'match room-1',
  title: 'Match: Ann vs Ben',
  boards: [devtoolsBoard('Ann', 0, 3), devtoolsBoard('Ben', 1, 4)],
};

export const DEVTOOLS_SOLO: SharedGame = {
  seenAt: 0,
  id: 'solo p-cid',
  title: "Cid's solo game",
  boards: [
    {
      player: 'Cid',
      target: { kind: 'solo', playerId: 'p-cid' },
      state: createGame(SPRINT_SETTINGS, DEFAULT_HANDLING, 5),
    },
  ],
};

export const PASSKEYS: Passkey[] = [
  {
    id: '6f9c1c1e-6a3b-4a8e-9a43-1b2c3d4e5f60',
    name: 'MacBook',
    createdAt: '2026-11-02T18:20:00.000Z',
    lastUsedAt: '2026-12-10T09:15:00.000Z',
  },
  {
    id: '0b7d2f4a-1c5e-4f8a-b9d6-7e8f9a0b1c2d',
    name: 'Phone',
    createdAt: '2026-12-01T12:00:00.000Z',
    lastUsedAt: null,
  },
];
