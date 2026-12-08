import type { AdminRoom, RunningGame } from './admin';
import type { GameMode, Season, SoloLeaderboardEntry, Variant } from './games';
import { isRecord } from './guards';
import type { RankedLeaderboardEntry, RankedLadderOverview } from './ranked';
import type { ReplayRoundSummary } from './replays';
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

export function parseJsonRpc(value: unknown): JsonRpcRequest | null {
  if (!isRecord(value) || value['jsonrpc'] !== '2.0') return null;
  const { id, method, params } = value;
  if (typeof method !== 'string') return null;
  if (id !== undefined && typeof id !== 'string' && typeof id !== 'number') return null;
  if (params !== undefined && !isRecord(params)) return null;
  return { id: id ?? null, method, params: params ?? {} };
}

export interface McpTool {
  name: string;
  description: string;
  inputSchema: { type: 'object'; properties: Record<string, object>; required: string[] };
}

export interface McpSettingsVersion {
  id: number;
  mode: GameMode;
  variant: Variant;
  since: IsoTime;
  savedBy: string | null;
}

export interface McpSeason extends Season {
  games: number;
  players: number;
}

export interface SettingsDifference {
  label: string;
  path: string;
  from: unknown;
  to: unknown;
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
