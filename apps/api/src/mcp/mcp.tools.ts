import { Injectable, NotFoundException } from '@nestjs/common';
import { GAME_RULES_VERSION, summarizeReplay } from '@blubbio/game';
import {
  GAME_MODES,
  type GameMode,
  type McpGame,
  type McpLadder,
  type McpLiveOverview,
  type McpSeason,
  type McpSettingsVersion,
  type McpTool,
  type ModeSettings,
  type Parsed,
  type ReplayFile,
  type SettingsDifference,
  type Variant,
  isOneOf,
  isVariantOf,
  isWholeIn,
  roundWins,
  seatReplay,
  settingsDifferences,
} from '@blubbio/shared';
import { ChannelService } from '../channel/channel.service';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { GamesService } from '../games/games.service';
import { ReplaysService } from '../games/replays.service';
import { RankedService } from '../ranked/ranked.service';
import { RoomsService } from '../rooms/rooms.service';
import { RunningGamesService } from '../rooms/running-games.service';

type Args = Record<string, unknown>;
type SettingsAsked = { mode: GameMode; season: number } | { mode: GameMode; variant?: Variant };
type VariantAsked = { mode: GameMode; variant?: Variant };

export interface RunnableTool {
  tool: McpTool;
  call(args: Args): Promise<Parsed<unknown>>;
}

interface ToolSpec<I> {
  name: string;
  description: string;
  properties?: Record<string, object>;
  required?: string[];
  parse(args: Args): Parsed<I>;
  run(input: I): Promise<unknown> | unknown;
}

function tool<I>(spec: ToolSpec<I>): RunnableTool {
  const { name, description, properties = {}, required = [] } = spec;
  return {
    tool: { name, description, inputSchema: { type: 'object', properties, required } },
    async call(args): Promise<Parsed<unknown>> {
      const input = spec.parse(args);
      return input.ok ? { ok: true, value: await spec.run(input.value) } : input;
    },
  };
}

const NONE: Parsed<null> = { ok: true, value: null };
const SEASON_ID = { min: 1, max: 2 ** 31 - 1 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MODE = { type: 'string', enum: [...GAME_MODES], description: 'The game mode.' };
const VARIANT = {
  type: 'string',
  description:
    "The mode's variant, such as rising or ranked. The mode's first variant if left out.",
};
const SEASON = {
  type: 'integer',
  description: 'A settings version (season) id, from list_settings or list_seasons.',
};

function modeOf(args: Args): Parsed<GameMode> {
  const { mode } = args;
  return isOneOf(GAME_MODES, mode)
    ? { ok: true, value: mode }
    : { ok: false, error: `mode is one of ${GAME_MODES.join(', ')}.` };
}

function variantOf(mode: GameMode, args: Args): Parsed<Variant | undefined> {
  const { variant } = args;
  if (variant === undefined) return { ok: true, value: undefined };
  return isVariantOf(mode, variant)
    ? { ok: true, value: variant }
    : { ok: false, error: `${String(variant)} isn't a variant of ${mode}.` };
}

function seasonOf(args: Args, key: string): Parsed<number> {
  const value = args[key];
  return isWholeIn(value, SEASON_ID)
    ? { ok: true, value }
    : { ok: false, error: `${key} is a season id.` };
}

function versionOf({ id, mode, variant, since, savedBy }: ModeSettings): McpSettingsVersion {
  return { id, mode, variant, since, savedBy };
}

function gameOf(id: string, file: ReplayFile, seat: number): McpGame {
  const summarized = file.rulesVersion === GAME_RULES_VERSION;
  return {
    id,
    mode: file.mode,
    playedAt: file.playedAt,
    rulesVersion: file.rulesVersion,
    seat,
    wins: roundWins(file),
    rounds: file.rounds.map(({ winner, duration, boards }, round) => ({
      winner,
      duration,
      boards: boards.map((_, board) => ({
        player: file.players[board] ?? null,
        summary: summarized ? summarizeReplay(seatReplay(file, round, board)) : null,
      })),
    })),
  };
}

@Injectable()
export class McpTools {
  readonly all: readonly RunnableTool[];

  constructor(
    private readonly gameSettings: GameSettingsService,
    private readonly games: GamesService,
    private readonly replays: ReplaysService,
    private readonly ranked: RankedService,
    private readonly channel: ChannelService,
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
  ) {
    this.all = [
      tool({
        name: 'list_settings',
        description:
          'The settings version (season) every mode and variant plays right now, as the server has it loaded.',
        parse: () => NONE,
        run: (): McpSettingsVersion[] => this.gameSettings.all().map(versionOf),
      }),
      tool<SettingsAsked>({
        name: 'get_settings',
        description:
          "A mode's full game settings: a season by its id, or what a variant plays now when no season is given.",
        properties: { mode: MODE, variant: VARIANT, season: SEASON },
        required: ['mode'],
        parse: (args) => {
          const mode = modeOf(args);
          if (!mode.ok) return mode;
          if (args['season'] !== undefined) {
            const season = seasonOf(args, 'season');
            return season.ok
              ? { ok: true, value: { mode: mode.value, season: season.value } }
              : season;
          }
          const variant = variantOf(mode.value, args);
          return variant.ok
            ? { ok: true, value: { mode: mode.value, variant: variant.value } }
            : variant;
        },
        run: (input) =>
          'season' in input
            ? this.season(input.mode, input.season)
            : this.gameSettings.currentFor(input.mode, input.variant),
      }),
      tool<{ mode: GameMode; from: number; to: number }>({
        name: 'compare_settings',
        description:
          'What changed between two seasons of a mode, setting by setting, with the labels of the admin settings page.',
        properties: { mode: MODE, from: SEASON, to: SEASON },
        required: ['mode', 'from', 'to'],
        parse: (args) => {
          const mode = modeOf(args);
          const from = seasonOf(args, 'from');
          const to = seasonOf(args, 'to');
          if (!mode.ok) return mode;
          if (!from.ok) return from;
          if (!to.ok) return to;
          return { ok: true, value: { mode: mode.value, from: from.value, to: to.value } };
        },
        run: async ({ mode, from, to }): Promise<SettingsDifference[]> => {
          const [before, after] = await Promise.all([
            this.season(mode, from),
            this.season(mode, to),
          ]);
          return settingsDifferences(before.settings, after.settings);
        },
      }),
      tool<VariantAsked>({
        name: 'list_seasons',
        description:
          "A variant's seasons, newest first, each with how many games were played in it and by how many players.",
        properties: { mode: MODE, variant: VARIANT },
        required: ['mode'],
        parse: (args) => {
          const mode = modeOf(args);
          if (!mode.ok) return mode;
          const variant = variantOf(mode.value, args);
          return variant.ok
            ? { ok: true, value: { mode: mode.value, variant: variant.value } }
            : variant;
        },
        run: async ({ mode, variant }): Promise<McpSeason[]> => {
          const seasons = await this.gameSettings.seasons(mode, variant);
          const played = await this.games.seasonPlay(seasons.map(({ id }) => id));
          return seasons.map((season) => ({
            ...season,
            ...(played.get(season.id) ?? { games: 0, players: 0 }),
          }));
        },
      }),
      tool<string>({
        name: 'get_game',
        description:
          "A recorded game with every round: who played, who won, how long it lasted, and each board's stats counted from the replay. Stats are null for games played under older rules.",
        properties: { gameId: { type: 'string', description: "The game's id." } },
        required: ['gameId'],
        parse: ({ gameId }) =>
          typeof gameId === 'string' && UUID.test(gameId)
            ? { ok: true, value: gameId }
            : { ok: false, error: 'gameId is a game id.' },
        run: async (gameId): Promise<McpGame> => {
          const { file, seat } = await this.replays.replayOf(gameId);
          return gameOf(gameId, file, seat);
        },
      }),
      tool({
        name: 'ranked_ladder',
        description:
          'The top of the ranked leaderboard, how many players are in each rank, and how many are still unranked.',
        parse: () => NONE,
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
          "What's happening now: players online and playing, every room with its players, and the solo games being played.",
        parse: () => NONE,
        run: async (): Promise<McpLiveOverview> => ({
          stats: await this.channel.stats(),
          rooms: this.rooms.adminRooms(),
          soloGames: this.runningGames.all(),
        }),
      }),
    ];
  }

  private async season(mode: GameMode, id: number): Promise<ModeSettings> {
    const found = await this.gameSettings.find(id, mode);
    if (!found) throw new NotFoundException(`There's no ${mode} season ${id}.`);
    return found;
  }
}
