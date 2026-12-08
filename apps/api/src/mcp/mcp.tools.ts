import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  GAME_MODES,
  type GameMode,
  MODE_VARIANTS,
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
  type Variant,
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

const VARIANTS: readonly Variant[] = Object.values(MODE_VARIANTS).flat();
const SEASON_ID = { min: 1, max: 2 ** 31 - 1 };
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
const VARIANT = arg(
  {
    type: 'string',
    description: "The mode's variant, such as rising or ranked; its first variant if left out.",
  },
  (value): value is Variant => isOneOf(VARIANTS, value),
  'a variant, such as rising or ranked',
);
const SEASON = arg(
  {
    type: 'integer',
    description: 'A season (settings version) id, from list_settings or list_seasons.',
  },
  (value): value is number => isWholeIn(value, SEASON_ID),
  'a season id',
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

function versionOf({ id, mode, variant, since, savedBy }: ModeSettings): McpSettingsVersion {
  return { id, mode, variant, since, savedBy };
}

@Injectable()
export class McpTools {
  readonly all: readonly RunnableTool[] = [
    tool({
      name: 'list_settings',
      description:
        'The season every mode and variant plays right now, as the server has it loaded.',
      args: {},
      run: (): McpSettingsVersion[] => this.gameSettings.all().map(versionOf),
    }),
    tool({
      name: 'get_settings',
      description:
        "A mode's full game settings: a season by its id, or what a variant plays now when no season is given.",
      args: { mode: MODE, variant: optional(VARIANT), season: optional(SEASON) },
      run: ({ mode, variant, season }): ModeSettings | Promise<ModeSettings> =>
        season === undefined
          ? this.gameSettings.currentFor(mode, variant)
          : this.season(mode, season),
    }),
    tool({
      name: 'compare_settings',
      description:
        'What changed between two seasons of a mode, setting by setting, with the labels of the admin settings page.',
      args: { mode: MODE, from: SEASON, to: SEASON },
      run: async ({ mode, from, to }): Promise<SettingsDifference[]> => {
        const [before, after] = await Promise.all([this.season(mode, from), this.season(mode, to)]);
        return settingsDifferences(before.settings, after.settings);
      },
    }),
    tool({
      name: 'list_seasons',
      description:
        "A variant's seasons, newest first, each with how many games were played in it and by how many players.",
      args: { mode: MODE, variant: optional(VARIANT) },
      run: async ({ mode, variant }): Promise<McpSeason[]> => {
        const seasons = await this.gameSettings.seasons(mode, variant);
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
        "The global leaderboard of a solo mode's season, best first: each player's best result, a sprint's time in ms, a highscore's points or the ms a survival run reached. The season a variant plays now when no season is given.",
      args: { mode: SOLO_MODE, variant: optional(VARIANT), season: optional(SEASON) },
      run: async ({ mode, variant, season }): Promise<McpSoloLeaderboard> => {
        const { id } =
          season === undefined
            ? this.gameSettings.currentFor(mode, variant)
            : await this.season(mode, season);
        const { entries } = await this.soloBests.leaderboard(null, mode, 'global', id);
        return { season: id, entries };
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
  ) {}

  private async season(mode: GameMode, id: number): Promise<ModeSettings> {
    const found = await this.gameSettings.find(id, mode);
    if (!found) throw new NotFoundException(`There's no ${mode} season ${id}.`);
    return found;
  }
}
