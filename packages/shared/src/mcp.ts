import type { AdminRoom, RunningGame } from './admin';
import type { ModeSettings } from './game-settings';
import type { GameMode, Season, SoloLeaderboardEntry, SoloMode } from './games';
import { type Parsed, isRecord } from './guards';
import type { RankedGame, RankedLeaderboardEntry, RankedLadderOverview } from './ranked';
import type { PublicProfile } from './profile';
import type { ProfileGame, ReplayRoundSummary } from './replays';
import type { ChannelStats, PlayerActivity } from './social';
import type { IsoTime } from './units';

export const MCP_PROTOCOL_VERSIONS = [
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
] as const;

export type JsonRpcId = string | number;

export interface JsonRpcRequest {
  id: JsonRpcId | null;
  method: string;
  params: Record<string, unknown>;
}

export const JSON_RPC_ERRORS = {
  invalidRequest: -32600,
  methodNotFound: -32601,
  invalidParams: -32602,
} as const;

export type JsonRpcResponse =
  | { jsonrpc: '2.0'; id: JsonRpcId | null; result: unknown }
  | { jsonrpc: '2.0'; id: JsonRpcId | null; error: { code: number; message: string } };

export function parseJsonRpc(value: unknown): Parsed<JsonRpcRequest> {
  if (!isRecord(value) || value['jsonrpc'] !== '2.0') {
    return { ok: false, error: 'Not a JSON-RPC 2.0 request.' };
  }
  const { id, method, params } = value;
  if (typeof method !== 'string') return { ok: false, error: 'The method is a string.' };
  if (id !== undefined && typeof id !== 'string' && typeof id !== 'number') {
    return { ok: false, error: 'The id is a string or a number.' };
  }
  if (params !== undefined && !isRecord(params)) {
    return { ok: false, error: 'The params are an object.' };
  }
  return { ok: true, value: { id: id ?? null, method, params: params ?? {} } };
}

export interface McpTool {
  name: string;
  description: string;
  inputSchema: { type: 'object'; properties: Record<string, object>; required: string[] };
}

export type McpSettingsVersion = Omit<ModeSettings, 'settings'>;

export interface McpSeason extends Season {
  games: number;
  players: number;
}

export interface McpGame {
  id: string;
  mode: GameMode;
  playedAt: IsoTime;
  rulesVersion: number;
  seat: number;
  wins: number[];
  rounds: ReplayRoundSummary[];
}

export interface McpSoloLeaderboard {
  season: number;
  entries: SoloLeaderboardEntry[];
}

export interface McpLadder {
  top: RankedLeaderboardEntry[];
  overview: RankedLadderOverview;
}

export interface McpOnlinePlayer {
  username: string;
  registered: boolean;
  activity: PlayerActivity;
}

export interface McpLiveOverview {
  stats: ChannelStats;
  online: McpOnlinePlayer[];
  rooms: AdminRoom[];
  soloGames: RunningGame[];
}

export const SEASON_METRICS = [
  'durationMs',
  'score',
  'shotsPerSecond',
  'cleared',
  'maxCombo',
  'attack',
] as const;
export type SeasonMetric = (typeof SEASON_METRICS)[number];

export interface Spread {
  p10: number;
  median: number;
  p90: number;
}

export interface McpSeasonStats {
  mode: GameMode;
  season: number;
  games: number;
  players: number;
  won: number;
  metrics: Record<SeasonMetric, Spread> | null;
}

export interface McpActivityDay {
  day: string;
  games: number;
  players: number;
  playtimeMs: number;
  registrations: number;
}

export interface McpPlayerBest {
  mode: SoloMode;
  season: number;
  best: SoloLeaderboardEntry | null;
}

export interface McpPlayer {
  profile: PublicProfile;
  bests: McpPlayerBest[];
  recentGames: ProfileGame[];
  rankedGames: RankedGame[];
}

export interface McpRankedSide {
  username: string;
  won: boolean;
  wins: number;
  ratingChange: number;
}

export interface McpRankedMatch {
  gameId: string;
  playedAt: IsoTime;
  season: number | null;
  players: McpRankedSide[];
}
