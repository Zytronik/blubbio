import type { HandlingSettings } from '@blubbio/game';
import type { LeaderboardScope } from './games';
import type { PlayerCard } from './social';
import type { Ms } from '@blubbio/game';
import type { BySeat, IsoTime } from './units';

export const RANKS = [
  { id: 'e_minus', spoken: 'small epsilon', top: 100 },
  { id: 'e_plus', spoken: 'capital Epsilon', top: 95 },
  { id: 'd_minus', spoken: 'small delta', top: 90 },
  { id: 'd_plus', spoken: 'capital Delta', top: 84 },
  { id: 'c_minus', spoken: 'small gamma', top: 78 },
  { id: 'c_plus', spoken: 'capital Gamma', top: 70 },
  { id: 'b_minus', spoken: 'small beta', top: 62 },
  { id: 'b_plus', spoken: 'capital Beta', top: 54 },
  { id: 'a_minus', spoken: 'small alpha', top: 46 },
  { id: 'a_plus', spoken: 'capital Alpha', top: 38 },
  { id: 's_minus', spoken: 'small sigma', top: 30 },
  { id: 's_plus', spoken: 'capital Sigma', top: 23 },
  { id: 'w_minus', spoken: 'small omega', top: 17 },
  { id: 'w_plus', spoken: 'capital Omega', top: 11 },
  { id: 'p_minus', spoken: 'small pi', top: 5 },
  { id: 'p_plus', spoken: 'capital Pi', top: 1 },
] as const;
export type RankId = (typeof RANKS)[number]['id'];

export const RANKED_FIRST_TO = 3;
export const UNRANKED_DEVIATION = 200;
export const MIN_LADDER_PLAYERS = 20;
export const FIXED_LADDER: readonly number[] = [
  0, 1010, 1120, 1200, 1270, 1340, 1410, 1470, 1530, 1590, 1660, 1720, 1790, 1870, 1990, 2200,
];
export const VS_SCREEN_MS = 5000;

export type RankLadder = readonly number[];

export function ladderOf(ratingsBestFirst: readonly number[]): RankLadder {
  const count = ratingsBestFirst.length;
  if (count < MIN_LADDER_PLAYERS) return FIXED_LADDER;
  return RANKS.map(({ top }, index) => {
    if (index === 0) return 0;
    const at = Math.max(1, Math.ceil((count * top) / 100));
    return ratingsBestFirst[at - 1] ?? 0;
  });
}

export function rankIndex(rating: number, ladder: RankLadder): number {
  let index = 0;
  ladder.forEach((from, rank) => {
    if (rating >= from) index = rank;
  });
  return index;
}

export interface RankShare {
  rank: RankId;
  players: number;
}

export interface RankedLadderOverview {
  ranks: RankShare[];
  unranked: number;
}

export function rankShares(ratings: readonly number[], ladder: RankLadder): RankShare[] {
  return RANKS.map(({ id }, index) => ({
    rank: id,
    players: ratings.filter((rating) => rankIndex(rating, ladder) === index).length,
  }));
}

export interface RankStep {
  rank: RankId;
  at: number;
}

export interface RankedStanding {
  rating: number;
  deviation: number;
  unranked: boolean;
  rank: RankId;
  rankAt: number;
  next: RankStep | null;
  wasRanked: boolean;
  globalPlace: number | null;
  nationalPlace: number | null;
  played: number;
  won: number;
}

export interface RankedPace {
  bubblesPerSecond: number | null;
  attackPerMinute: number | null;
}

export interface OwnRankedStanding extends RankedStanding, RankedPace {}

export function standingOf(
  { rating, deviation }: { rating: number; deviation: number },
  ladder: RankLadder,
): Pick<RankedStanding, 'rating' | 'deviation' | 'unranked' | 'rank' | 'rankAt' | 'next'> {
  const index = rankIndex(rating, ladder);
  const step = (at: number): RankStep | null => {
    const rank = RANKS[at];
    const from = ladder[at];
    return rank && from !== undefined ? { rank: rank.id, at: Math.round(from) } : null;
  };
  return {
    rating: Math.round(rating),
    deviation: Math.round(deviation),
    unranked: deviation >= UNRANKED_DEVIATION,
    rank: RANKS[index]?.id ?? 'e_minus',
    rankAt: Math.round(ladder[index] ?? 0),
    next: step(index + 1),
  };
}

export function rankProgress(
  { rating, rankAt, next }: Pick<RankedStanding, 'rating' | 'rankAt' | 'next'>,
  leader: number | null = null,
): number {
  const goal = next?.at ?? leader;
  if (goal === null || goal <= rankAt) return 1;
  return Math.min(1, Math.max(0, (rating - rankAt) / (goal - rankAt)));
}

export function rankOf(rank: RankId): (typeof RANKS)[number] {
  return RANKS.find(({ id }) => id === rank) ?? RANKS[0];
}

export interface RankedPlayer extends PlayerCard {
  standing: RankedStanding;
}

export interface RankedMatchFound {
  roomId: string;
  players: BySeat<RankedPlayer>;
  firstWinChance: number;
}

export interface RankedQueueStatus {
  queued: number;
  playing: number;
}

export interface RankedOverview extends RankedQueueStatus {
  waited: Ms | null;
}

export interface RankedResult {
  won: boolean;
  change: number;
  before: RankedStanding;
  after: RankedStanding;
}

export interface RankedJoinRequest {
  handling: HandlingSettings;
}

export type RankedJoinResult = { ok: true } | { ok: false; error: string };

export interface RankedClientEvents {
  'ranked:watch': (ack: (overview: RankedOverview) => void) => void;
  'ranked:unwatch': () => void;
  'ranked:join': (request: RankedJoinRequest, ack: (result: RankedJoinResult) => void) => void;
  'ranked:leave': () => void;
}

export interface RankedServerEvents {
  'ranked:status': (status: RankedQueueStatus) => void;
  'ranked:queue': (waited: Ms | null) => void;
  'ranked:found': (found: RankedMatchFound) => void;
  'ranked:result': (result: RankedResult) => void;
}

export interface RankedLeaderboardQuery {
  scope: LeaderboardScope;
}

export interface RankedLeaderboardEntry extends RankedPace {
  place: number;
  player: PlayerCard;
  rating: number;
  deviation: number;
  rank: RankId;
  played: number;
  won: number;
}

export const RANKED_LEADERBOARD_SIZE = 50;

export interface RankedSide {
  player: PlayerCard;
  gameId: string;
  seat: number;
  won: boolean;
  ratingChange: number;
}

export interface RankedMatch {
  playedAt: IsoTime;
  season: number | null;
  wins: number[];
  players: RankedSide[];
}

export interface RankedGame {
  gameId: string;
  opponent: PlayerCard | null;
  won: boolean;
  score: [number, number];
  change: number;
  playedAt: string;
}

const START_GAP = 100;
const GAP_PER_SECOND = 15;

function allowedGap(waitedMs: number): number {
  return START_GAP + (GAP_PER_SECOND * waitedMs) / 1000;
}

export interface QueueEntry {
  id: string;
  rating: number;
  since: Ms;
}

export function canPair(a: QueueEntry, b: QueueEntry, now: number): boolean {
  const allowed = Math.max(allowedGap(now - a.since), allowedGap(now - b.since));
  return Math.abs(a.rating - b.rating) <= allowed;
}

export function pairQueue(queue: readonly QueueEntry[], now: number): [string, string][] {
  const waiting = queue.toSorted((a, b) => a.since - b.since);
  const paired = new Set<string>();
  const pairs: [string, string][] = [];
  for (const player of waiting) {
    if (paired.has(player.id)) continue;
    let best: QueueEntry | null = null;
    for (const other of waiting) {
      if (other.id === player.id || paired.has(other.id)) continue;
      if (!canPair(player, other, now)) continue;
      const gap = Math.abs(other.rating - player.rating);
      if (!best || gap < Math.abs(best.rating - player.rating)) best = other;
    }
    if (best) {
      paired.add(player.id).add(best.id);
      pairs.push([player.id, best.id]);
    }
  }
  return pairs;
}
