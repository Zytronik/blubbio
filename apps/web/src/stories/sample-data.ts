import {
  DEFAULT_HANDLING,
  DEFAULT_MODS,
  DEFAULT_SCORE,
  GAME_RULES_VERSION,
  type GameSettings,
  type Level,
  type ModId,
  NO_OPTIONS,
  type PlayerInput,
  SPRINT_SETTINGS,
  VERSUS_SETTINGS,
  boardReplays,
} from '@blubbio/game';
import { MODE_VARIANTS, type PlayedRound, recordMatch, replayFile } from '@blubbio/shared';
import type {
  Account,
  ChannelStats,
  FriendsOverview,
  NewsItem,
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

// Times relative to when the story renders, so the counters show something sensible.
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
    shotsPerSecond: Math.round(200_000 / time) / 100,
    mods: [],
    headStart: 0,
    achievedAt: '2026-12-02T18:00:00Z',
    replayGameId,
  };
}

function highscore(
  rank: number,
  username: string,
  points: number,
  mods: ModId[],
): SoloLeaderboardEntry {
  return { ...sprint(rank, username, 40_000), result: points, shotsPerSecond: 2.1, mods };
}

// `reached`: the time on the levels a run died at, `headStart` included
function survival(
  rank: number,
  username: string,
  reached: number,
  headStart: number,
): SoloLeaderboardEntry {
  return { ...sprint(rank, username, 40_000), result: reached, shotsPerSecond: 1.6, headStart };
}

export const LEADERBOARD: SoloLeaderboard = {
  entries: [
    sprint(1, 'simitomorrow', 38_412),
    sprint(2, 'Zytronik', 41_087, PROFILE.avatarUrl),
    sprint(3, 'bubblequeen', 45_930),
    // Played before replays were kept
    sprint(4, 'popcorn', 52_301, null, null),
  ],
  you: null,
};

// A guest's own times: kept in the browser, without replays
export const GUEST_SPRINTS: SoloLeaderboard = {
  entries: LEADERBOARD.entries.map((entry) => ({
    ...entry,
    username: SESSIONS.guest.user.username,
    avatarUrl: null,
    replayGameId: null,
  })),
  you: null,
};

export const LEADERBOARD_WITH_YOU: SoloLeaderboard = {
  entries: LEADERBOARD.entries.filter((entry) => entry.username !== 'Zytronik'),
  you: sprint(87, 'Zytronik', 71_560),
};

export const NO_SPRINTS: SoloLeaderboard = { entries: [], you: null };

// The mods variant's, with each run's mods
export const HIGHSCORE_LEADERBOARD: SoloLeaderboard = {
  entries: [
    highscore(1, 'Zytronik', 48_210, ['noAimLine', 'messy', 'noHold']),
    highscore(2, 'simitomorrow', 41_930, ['pressure']),
    highscore(3, 'bubblequeen', 30_455, []),
    highscore(4, 'popcorn', 12_880, ['easy']),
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
  series: null,
};

// Seat 0 is the story's user. The server's clock answers 0, so the match has run for half a minute.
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

// The match so far, as the server sends it with match:end
export const MATCH_RECORD: MatchRecord = recordMatch({
  ...MATCH_SNAPSHOT.start,
  inputs: MATCH_SNAPSHOT.inputs,
  duration: 30_000,
});

export const SPRINT_RESULT: GameResult = {
  mode: 'sprint',
  settingsId: 2,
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
    variant: 'standard',
    startedAt: minutesAgo(0.4),
  },
  {
    player: { id: 'guest-3', username: 'Guest-q1w2e3', isGuest: true },
    mode: 'sprint',
    variant: 'standard',
    startedAt: minutesAgo(1.2),
  },
  {
    player: { id: 'user-4', username: 'popcorn', isGuest: false },
    mode: 'highscore',
    variant: 'rising',
    startedAt: minutesAgo(0.9),
  },
  {
    player: { id: 'user-3', username: 'bubblequeen', isGuest: false },
    mode: 'survival',
    variant: 'headStart',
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
    series: { playerIds: ['user-3', 'user-4'], wins: [1, 2], round: 4 },
    createdAt: minutesAgo(25),
    gameStartedAt: minutesAgo(3),
    kicked: 1,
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

// A shot about every half second, aimed a little left or right in turn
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

// Both players shooting from the start; `offset` moves them apart.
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

// A first-to-3 match the watched player won 3–1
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
    // From 2:00, died 1:15 later
    {
      id: 'game-5',
      mode: 'survival',
      status: 'lost',
      duration: 75_000,
      stats: SPRINT_RESULT.summary.stats,
      headStart: 120_000,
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
  variant: 'standard',
  settings: SPRINT_SETTINGS,
  since: minutesAgo(60 * 24 * 3),
  savedBy: 'Zytronik',
};

// The current one first
export const SPRINT_SEASONS: Season[] = [
  { id: 2, since: SPRINT_MODE_SETTINGS.since, until: null },
  { id: 1, since: minutesAgo(60 * 24 * 40), until: SPRINT_MODE_SETTINGS.since },
];

// Highscore's mods variant as the migration wrote it: two minutes, every mod offered
const HIGHSCORE_SETTINGS: GameSettings = {
  ...SPRINT_SETTINGS,
  clearTarget: null,
  timeLimit: 120_000,
  score: DEFAULT_SCORE,
  mods: DEFAULT_MODS,
};

export const HIGHSCORE_MODE_SETTINGS: ModeSettings = {
  id: 7,
  mode: 'highscore',
  variant: 'mods',
  settings: HIGHSCORE_SETTINGS,
  since: minutesAgo(60 * 24),
  savedBy: null,
};

export const HIGHSCORE_SEASONS: Season[] = [
  { id: HIGHSCORE_MODE_SETTINGS.id, since: HIGHSCORE_MODE_SETTINGS.since, until: null },
];

// A full two minutes with mods
export const HIGHSCORE_RESULT: GameResult = {
  mode: 'highscore',
  settingsId: HIGHSCORE_MODE_SETTINGS.id,
  options: { mods: ['noAimLine', 'pressure'], headStart: 0 },
  replay: { ...SPRINT_RESULT.replay, settings: HIGHSCORE_SETTINGS, duration: 120_000 },
  summary: {
    ...SPRINT_RESULT.summary,
    duration: 120_000,
    stats: { ...SPRINT_RESULT.summary.stats, score: 41_930, level: 4 },
  },
};

// Survival as the migration wrote it: a row every 8 s, ×0.85 every 30 s, messier every minute
const SURVIVAL_LEVELS: Level[] = [
  8000, 6800, 5780, 4913, 4176, 3550, 3017, 2565, 2180, 1853, 1575, 1339, 1138, 1000,
].map((pushEvery, index) => ({
  from: index * 30_000,
  messiness: index < 2 ? 'clean' : index < 4 ? 'regular' : index < 6 ? 'bad' : 'worst',
  garbageDelay: 1000,
  pushEvery,
  pushRows: index >= 10 ? 3 : index >= 6 ? 2 : 1,
  aimLine: 100,
  landing: 100,
  scoreMultiplier: 100,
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
  variant: 'classic',
  settings: SURVIVAL_SETTINGS,
  since: minutesAgo(60 * 24),
  savedBy: null,
};

export const SURVIVAL_HEAD_START_SETTINGS: ModeSettings = {
  ...SURVIVAL_MODE_SETTINGS,
  id: 9,
  variant: 'headStart',
  settings: { ...SURVIVAL_SETTINGS, headStarts: [60_000, 120_000, 180_000] },
};

export const SURVIVAL_SEASONS: Season[] = [
  { id: SURVIVAL_HEAD_START_SETTINGS.id, since: SURVIVAL_MODE_SETTINGS.since, until: null },
];

// The head start variant's: each run reached its time from where it started
export const SURVIVAL_LEADERBOARD: SoloLeaderboard = {
  entries: [
    survival(1, 'simitomorrow', 412_350, 180_000),
    survival(2, 'Zytronik', 301_870, 120_000),
    survival(3, 'bubblequeen', 254_020, 0),
  ],
  you: null,
};

// Died at 2:34 from the start
export const SURVIVAL_RESULT: GameResult = {
  mode: 'survival',
  settingsId: SURVIVAL_MODE_SETTINGS.id,
  options: NO_OPTIONS,
  replay: { ...SPRINT_RESULT.replay, settings: SURVIVAL_SETTINGS, duration: 154_320 },
  summary: {
    ...SPRINT_RESULT.summary,
    status: 'lost',
    duration: 154_320,
    stats: { ...SPRINT_RESULT.summary.stats, level: 6 },
  },
};

// Started at 2:00 and lasted 1:15, so it reached 3:15.
export const SURVIVAL_HEAD_START_RESULT: GameResult = {
  ...SURVIVAL_RESULT,
  settingsId: SURVIVAL_HEAD_START_SETTINGS.id,
  options: { mods: [], headStart: 120_000 },
  summary: {
    ...SURVIVAL_RESULT.summary,
    duration: 75_000,
    stats: { ...SPRINT_RESULT.summary.stats, level: 3 },
  },
};

// Every highscore variant; only the mods one offers mods.
const HIGHSCORE_VARIANTS: ModeSettings[] = MODE_VARIANTS.highscore.map((variant, index) =>
  variant === 'mods'
    ? HIGHSCORE_MODE_SETTINGS
    : {
        ...HIGHSCORE_MODE_SETTINGS,
        id: 3 + index,
        variant,
        settings: { ...HIGHSCORE_SETTINGS, mods: SPRINT_SETTINGS.mods },
      },
);

// Versus as the migration wrote it
export const ADMIN_GAME_SETTINGS: ModeSettings[] = [
  SPRINT_MODE_SETTINGS,
  ...HIGHSCORE_VARIANTS,
  SURVIVAL_MODE_SETTINGS,
  SURVIVAL_HEAD_START_SETTINGS,
  {
    id: 1,
    mode: 'versus',
    variant: 'ranked',
    settings: VERSUS_SETTINGS,
    since: minutesAgo(60 * 24 * 40),
    savedBy: null,
  },
];

// A sprint a few shots in
export const LIVE_SOLO: LiveSolo = {
  player: { id: 'user-2', username: 'simitomorrow', isGuest: false },
  mode: 'sprint',
  variant: 'standard',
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

// One of each: in a solo game, in a room's match, in the menus, offline; and a request each way
export const FRIENDS: FriendsOverview = {
  friends: [
    { ...SIMI, activity: { kind: 'solo', mode: 'sprint' } },
    {
      ...GAINZ,
      activity: { kind: 'room', roomId: 'ROOM42', roomName: "Gainz's room", playing: true },
    },
    { ...QUEEN, activity: { kind: 'menus' } },
    { ...NEMO, activity: { kind: 'offline' } },
  ],
  incoming: [POPCORN],
  outgoing: [{ id: 'user-7', username: 'latecomer', avatarUrl: null, country: null }],
};

export const NO_FRIENDS: FriendsOverview = { friends: [], incoming: [], outgoing: [] };

export const NEWS: NewsItem[] = [
  {
    id: 3,
    username: SIMI.username,
    avatarUrl: null,
    mode: 'sprint',
    variant: 'standard',
    rank: 1,
    result: 38_412,
    at: minutesAgo(4),
  },
  {
    id: 2,
    username: GAINZ.username,
    avatarUrl: GAINZ.avatarUrl,
    mode: 'highscore',
    variant: 'rising',
    rank: 3,
    result: 182_400,
    at: minutesAgo(95),
  },
  {
    id: 1,
    username: QUEEN.username,
    avatarUrl: null,
    mode: 'survival',
    variant: 'classic',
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

// Ranked once, then away long enough to be unranked again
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

// The variants the wiki's pages show settings of, besides sprint's
export const WIKI_SETTINGS = {
  'GET game-settings/highscore/steady': { ...HIGHSCORE_MODE_SETTINGS, variant: 'steady' },
  'GET game-settings/survival/headStart': SURVIVAL_HEAD_START_SETTINGS,
};
