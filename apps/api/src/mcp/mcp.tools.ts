import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  FEATURE_STATUSES,
  type FeatureRequest,
  type FeatureStatus,
  GAME_MODES,
  type ActivityDay,
  type McpPlayer,
  type McpPlayerBest,
  type RankedMatch,
  type SeasonStats,
  type NewsItem,
  USERNAME_MAX_LENGTH,
  type GameMode,
  type McpGame,
  type McpLadder,
  type McpLiveOverview,
  type McpSeason,
  type McpSettingsVersion,
  type McpSoloLeaderboard,
  type McpTool,
  type ModeSettings,
  type SettingsDifference,
  SOLO_MODES,
  type SoloMode,
  isOneOf,
  isRegistered,
  isWholeIn,
  roundWins,
  settingsDifferences,
  summarizeRounds,
} from '@blubbio/shared';
import { ChannelService } from '../channel/channel.service';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { GamesService } from '../games/games.service';
import { ReplaysService } from '../games/replays.service';
import { SoloBestsService } from '../games/solo-bests.service';
import { RankedService } from '../ranked/ranked.service';
import { PresenceService } from '../rooms/presence.service';
import { RoomsService } from '../rooms/rooms.service';
import { RunningGamesService } from '../rooms/running-games.service';
import { RoadmapService } from '../roadmap/roadmap.service';
import { Players } from '../users/players';
import { UsersService } from '../users/users.service';

interface Arg<T> {
  schema: { type: string; description: string; enum?: readonly string[] };
  required: boolean;
  parse(value: unknown, name: string): T;
}

function arg<T>(
  schema: Arg<T>['schema'],
  is: (value: unknown) => value is T,
  wanted: string,
): Arg<T> {
  return {
    schema,
    required: true,
    parse(value, name): T {
      if (is(value)) return value;
      throw new BadRequestException(`${name} is ${wanted}.`);
    },
  };
}

function optional<T>(inner: Arg<T>): Arg<T | undefined> {
  return {
    ...inner,
    required: false,
    parse: (value, name): T | undefined =>
      value === undefined ? undefined : inner.parse(value, name),
  };
}

const SEASON_ID = { min: 1, max: 2 ** 31 - 1 };
const MAX_DAYS = 90;
const MAX_LIMIT = 50;
const DEFAULT_DAYS = 14;
const DEFAULT_LIMIT = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MODE = arg(
  { type: 'string', enum: GAME_MODES, description: 'The game mode.' },
  (value): value is GameMode => isOneOf(GAME_MODES, value),
  `one of ${GAME_MODES.join(', ')}`,
);
const SOLO_MODE = arg(
  { type: 'string', enum: SOLO_MODES, description: 'The solo game mode.' },
  (value): value is SoloMode => isOneOf(SOLO_MODES, value),
  `one of ${SOLO_MODES.join(', ')}`,
);
const SEASON = arg(
  {
    type: 'integer',
    description: 'A season (settings version) id, from list_settings or list_seasons.',
  },
  (value): value is number => isWholeIn(value, SEASON_ID),
  'a season id',
);
const USERNAME = arg(
  { type: 'string', description: "A registered player's username." },
  (value): value is string =>
    typeof value === 'string' && value.length > 0 && value.length <= USERNAME_MAX_LENGTH,
  'a username',
);
const DAYS = arg(
  { type: 'integer', description: `How many days back, today included: 1 to ${MAX_DAYS}.` },
  (value): value is number => isWholeIn(value, { min: 1, max: MAX_DAYS }),
  `a whole number of days from 1 to ${MAX_DAYS}`,
);
const LIMIT = arg(
  { type: 'integer', description: `How many at most: 1 to ${MAX_LIMIT}.` },
  (value): value is number => isWholeIn(value, { min: 1, max: MAX_LIMIT }),
  `a whole number from 1 to ${MAX_LIMIT}`,
);
const STATUS = arg(
  { type: 'string', enum: FEATURE_STATUSES, description: 'Only requests with this status.' },
  (value): value is FeatureStatus => isOneOf(FEATURE_STATUSES, value),
  `one of ${FEATURE_STATUSES.join(', ')}`,
);
const GAME_ID = arg(
  { type: 'string', description: "The game's id." },
  (value): value is string => typeof value === 'string' && UUID.test(value),
  'a game id',
);

type Args = Record<string, Arg<unknown>>;
type Input<A extends Args> = { [K in keyof A]: A[K] extends Arg<infer T> ? T : never };

export interface RunnableTool {
  tool: McpTool;
  call(given: Record<string, unknown>): Promise<unknown>;
}

function tool<A extends Args>(spec: {
  name: string;
  description: string;
  args: A;
  run(input: Input<A>): unknown;
}): RunnableTool {
  const { name, description, args, run } = spec;
  const entries = Object.entries(args);
  const properties = Object.fromEntries(entries.map(([key, { schema }]) => [key, schema]));
  const required = entries.filter(([, entry]) => entry.required).map(([key]) => key);
  return {
    tool: { name, description, inputSchema: { type: 'object', properties, required } },
    call: async (given): Promise<unknown> => {
      const parsed = entries.map(([key, { parse }]) => [key, parse(given[key], key)]);
      return run(Object.fromEntries(parsed) as Input<A>);
    },
  };
}

function versionOf({ settings: _settings, ...version }: ModeSettings): McpSettingsVersion {
  return version;
}

@Injectable()
export class McpTools {
  readonly all: readonly RunnableTool[] = [
    tool({
      name: 'list_settings',
      description: 'The season every mode plays right now, as the server has it loaded.',
      args: {},
      run: (): McpSettingsVersion[] => this.gameSettings.all().map(versionOf),
    }),
    tool({
      name: 'get_settings',
      description:
        "A mode's full game settings: a season by its id, or what it plays now when no season is given.",
      args: { mode: MODE, season: optional(SEASON) },
      run: ({ mode, season }): Promise<ModeSettings> => this.settingsFor(mode, season),
    }),
    tool({
      name: 'compare_settings',
      description:
        'What changed between two seasons of a mode, setting by setting, with the labels of the admin settings page.',
      args: { mode: MODE, from: SEASON, to: SEASON },
      run: async ({ mode, from, to }): Promise<SettingsDifference[]> => {
        const [before, after] = await Promise.all([
          this.settingsFor(mode, from),
          this.settingsFor(mode, to),
        ]);
        return settingsDifferences(before.settings, after.settings);
      },
    }),
    tool({
      name: 'list_seasons',
      description:
        "A mode's seasons, newest first, each with how many games were played in it and by how many players.",
      args: { mode: MODE },
      run: async ({ mode }): Promise<McpSeason[]> => {
        const seasons = await this.gameSettings.settingsVersions(mode);
        const played = await this.games.seasonPlay(seasons.map(({ id }) => id));
        return seasons.map((season) => ({
          ...season,
          ...(played.get(season.id) ?? { games: 0, players: 0 }),
        }));
      },
    }),
    tool({
      name: 'solo_leaderboard',
      description:
        "The global leaderboard of the season a solo mode's settings version belongs to, best first: each player's best result, a sprint's time in ms, a highscore's points or the ms a survival run reached. The season the mode plays now when no settings version is given; a season holds every settings version saved while it ran.",
      args: { mode: SOLO_MODE, season: optional(SEASON) },
      run: async ({ mode, season }): Promise<McpSoloLeaderboard> => {
        const { seasonId } = await this.settingsFor(mode, season);
        return { season: seasonId, entries: await this.soloBests.top(mode, seasonId) };
      },
    }),
    tool({
      name: 'get_game',
      description:
        "A recorded game with every round: who played, who won, how long it lasted, and each board's stats counted from the replay. Stats are null for games played under older rules.",
      args: { gameId: GAME_ID },
      run: async ({ gameId }): Promise<McpGame> => {
        const { file, seat } = await this.replays.replayOf(gameId);
        const { mode, playedAt, rulesVersion } = file;
        const rounds = summarizeRounds(file);
        return { id: gameId, mode, playedAt, rulesVersion, seat, wins: roundWins(file), rounds };
      },
    }),
    tool({
      name: 'ranked_ladder',
      description:
        'The top of the ranked leaderboard, how many players are in each rank, and how many are still unranked.',
      args: {},
      run: async (): Promise<McpLadder> => {
        const [top, overview] = await Promise.all([
          this.ranked.leaderboard('global', null),
          this.ranked.ladderOverview(),
        ]);
        return { top, overview };
      },
    }),
    tool({
      name: 'season_stats',
      description:
        "How a mode's season played: games, players, games won, and the 10th percentile, median and 90th percentile of each board's duration (ms), score, shots per second, bubbles cleared, best combo and attack. One row per board: a versus match counts each player's. The season the mode plays now when no season is given; with compare_settings, it shows what a settings change did.",
      args: { mode: MODE, season: optional(SEASON) },
      run: async ({ mode, season }): Promise<SeasonStats> => {
        const { id } = await this.settingsFor(mode, season);
        return this.games.seasonStats(mode, id);
      },
    }),
    tool({
      name: 'player',
      description:
        "A registered player: their public profile with ranked standing, their best in each solo mode's current season with its rank, their latest games, and their latest ranked matches (as ranked_matches gives them). Unknown or banned players aren't found.",
      args: { username: USERNAME },
      run: async ({ username }): Promise<McpPlayer> => {
        const user = await this.players.player(username);
        const [profile, recent, rankedMatches, bests] = await Promise.all([
          this.users.profileOf(user),
          this.replays.gamesOf(user, {}),
          this.ranked.recentMatches(DEFAULT_LIMIT, user.id),
          Promise.all(
            SOLO_MODES.map(async (mode): Promise<McpPlayerBest> => {
              const { seasonId } = this.gameSettings.currentFor(mode);
              const best = await this.soloBests.bestOf(user.id, mode, { seasonId });
              return { mode, season: seasonId, best };
            }),
          ),
        ]);
        return { profile, bests, recentGames: recent.games, rankedMatches };
      },
    }),
    tool({
      name: 'activity',
      description: `Day by day (UTC), newest last: games played, players who played, time played by all boards together (ms) and new registrations. The last ${DEFAULT_DAYS} days when no days are given.`,
      args: { days: optional(DAYS) },
      run: ({ days }): Promise<ActivityDay[]> =>
        this.channel.activity(days ?? DEFAULT_DAYS, new Date()),
    }),
    tool({
      name: 'feature_requests',
      description:
        "Players' feature requests from the roadmap page (banned players' hidden), the most voted first: title, description, author, status (open, review, planned, now, shipped, declined), the version a shipped one came in, and votes.",
      args: { status: optional(STATUS) },
      run: async ({ status }): Promise<FeatureRequest[]> => {
        const all = await this.roadmap.all(null);
        return status === undefined ? all : all.filter((request) => request.status === status);
      },
    }),
    tool({
      name: 'ranked_matches',
      description: `The latest ranked matches without banned players, newest first, each with both players, who won, the rounds each won, the rating each gained or lost and the season. One player's matches when a username is given; ${DEFAULT_LIMIT} when no limit is given.`,
      args: { username: optional(USERNAME), limit: optional(LIMIT) },
      run: async ({ username, limit }): Promise<RankedMatch[]> => {
        const user = username === undefined ? undefined : await this.players.player(username);
        return this.ranked.recentMatches(limit ?? DEFAULT_LIMIT, user?.id);
      },
    }),
    tool({
      name: 'news',
      description:
        "The channel's news (banned players' hidden): the latest results that reached a solo mode's global top, with player, mode, rank and result.",
      args: {},
      run: (): Promise<NewsItem[]> => this.channel.latestNews(),
    }),
    tool({
      name: 'live_overview',
      description:
        "What's happening now: who is online and what each is doing, every room with its players, and the solo games being played.",
      args: {},
      run: async (): Promise<McpLiveOverview> => ({
        stats: await this.channel.stats(),
        online: this.presence.online().map((player) => ({
          username: player.username,
          registered: isRegistered(player),
          activity: this.presence.activity(player.id, null),
        })),
        rooms: this.rooms.adminRooms(),
        soloGames: this.runningGames.all(),
      }),
    }),
  ];

  constructor(
    private readonly gameSettings: GameSettingsService,
    private readonly games: GamesService,
    private readonly replays: ReplaysService,
    private readonly soloBests: SoloBestsService,
    private readonly ranked: RankedService,
    private readonly channel: ChannelService,
    private readonly rooms: RoomsService,
    private readonly presence: PresenceService,
    private readonly runningGames: RunningGamesService,
    private readonly players: Players,
    private readonly users: UsersService,
    private readonly roadmap: RoadmapService,
  ) {}

  private async settingsFor(mode: GameMode, season: number | undefined): Promise<ModeSettings> {
    if (season === undefined) return this.gameSettings.currentFor(mode);
    const found = await this.gameSettings.find(season, mode);
    if (!found) throw new NotFoundException(`There's no ${mode} season ${season}.`);
    return found;
  }
}
