import type { HandlingSettings } from '@blubbio/game';
import type { LeaderboardScope } from './games';
import type { PlayerCard } from './social';

// Ranks from worst to best, with v1's letters. `top`: the share of ranked players (%) a rank
// starts at, counted from the best, as in v1.
export const RANKS = [
  { id: 'e_minus', glyph: 'ε', name: 'E-', top: 100 },
  { id: 'e_plus', glyph: 'Ε', name: 'E+', top: 95 },
  { id: 'd_minus', glyph: 'δ', name: 'D-', top: 90 },
  { id: 'd_plus', glyph: 'Δ', name: 'D+', top: 84 },
  { id: 'c_minus', glyph: 'γ', name: 'C-', top: 78 },
  { id: 'c_plus', glyph: 'Γ', name: 'C+', top: 70 },
  { id: 'b_minus', glyph: 'β', name: 'B-', top: 62 },
  { id: 'b_plus', glyph: 'Β', name: 'B+', top: 54 },
  { id: 'a_minus', glyph: 'α', name: 'A-', top: 46 },
  { id: 'a_plus', glyph: 'Α', name: 'A+', top: 38 },
  { id: 's_minus', glyph: 'σ', name: 'S-', top: 30 },
  { id: 's_plus', glyph: 'Σ', name: 'S+', top: 23 },
  { id: 'w_minus', glyph: 'ω', name: 'W-', top: 17 },
  { id: 'w_plus', glyph: 'Ω', name: 'W+', top: 11 },
  { id: 'p_minus', glyph: 'π', name: 'P-', top: 5 },
  { id: 'p_plus', glyph: 'Π', name: 'P+', top: 1 },
] as const;
export type RankId = (typeof RANKS)[number]['id'];

// Round wins that take a ranked match
export const RANKED_FIRST_TO = 2;
// Until a rating is this sure, the player is unranked: no rank of their own, only where
// they're probably at, no place and not on the leaderboard. New players start unranked, and
// those away long enough become it again: the deviation grows each day without a match.
export const UNRANKED_DEVIATION = 200;
// With fewer ranked players than this, ranks follow FIXED_LADDER instead of the players.
export const MIN_LADDER_PLAYERS = 20;
// Glicko ratings where each rank starts with the players spread around 1500 (σ 300), worst first
export const FIXED_LADDER: readonly number[] = [
  0, 1010, 1120, 1200, 1270, 1340, 1410, 1470, 1530, 1590, 1660, 1720, 1790, 1870, 1990, 2200,
];
// How long both players see who they're up against before the first round
export const VS_SCREEN_MS = 5000;

// By rank, worst first: the rating each one starts at
export type RankLadder = readonly number[];

// Where each rank starts among `ratings` of every ranked player, best first: a rank starts at the
// rating of the player at its `top` share.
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

export interface RankStep {
  rank: RankId;
  // The rating where it starts
  at: number;
}

// A player's ranked standing, as their profile and the ranked page show it. Ratings are rounded.
export interface RankedStanding {
  rating: number;
  deviation: number;
  unranked: boolean;
  // Their rank, or while unranked the one they're probably at
  rank: RankId;
  // Where their rank starts: below it they drop to `previous`
  rankAt: number;
  previous: RankStep | null;
  next: RankStep | null;
  // Ranked at least once: an unranked player who was is shown where they're probably at,
  // a new one isn't.
  wasRanked: boolean;
  // Places among ranked players; null while unranked
  globalPlace: number | null;
  nationalPlace: number | null;
  played: number;
  won: number;
}

export function standingOf(
  { rating, deviation }: { rating: number; deviation: number },
  ladder: RankLadder,
): Pick<
  RankedStanding,
  'rating' | 'deviation' | 'unranked' | 'rank' | 'rankAt' | 'previous' | 'next'
> {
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
    previous: step(index - 1),
    next: step(index + 1),
  };
}

// How far a rating is from its rank's start to the next one's, 0–1
export function rankProgress({ rating, rankAt, next }: RankedStanding): number {
  if (!next) return 1;
  return Math.min(1, Math.max(0, (rating - rankAt) / (next.at - rankAt)));
}

export function rankOf(rank: RankId): (typeof RANKS)[number] {
  return RANKS.find(({ id }) => id === rank) ?? RANKS[0];
}

// Someone in a ranked match, as the screen before it shows them
export interface RankedPlayer extends PlayerCard {
  standing: RankedStanding;
}

export interface RankedMatchFound {
  roomId: string;
  // By seat
  players: RankedPlayer[];
  // The chance the first seat wins, 0–1
  firstWinChance: number;
}

export interface RankedQueueStatus {
  queued: number;
  // Seated in a ranked match
  playing: number;
}

export interface RankedOverview extends RankedQueueStatus {
  // ms the asking player has been waiting; null when they're not in the queue
  waited: number | null;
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
  // To the ranked page
  'ranked:status': (status: RankedQueueStatus) => void;
  'ranked:found': (found: RankedMatchFound) => void;
  'ranked:result': (result: RankedResult) => void;
}

export interface RankedLeaderboardQuery {
  scope: LeaderboardScope;
}

export interface RankedLeaderboardEntry {
  place: number;
  player: PlayerCard;
  rating: number;
  rank: RankId;
  played: number;
  won: number;
}

export const RANKED_LEADERBOARD_SIZE = 50;

// A ranked match of the player's, newest first on their page
export interface RankedGame {
  gameId: string;
  opponent: PlayerCard | null;
  won: boolean;
  // Round wins, the player's first
  score: [number, number];
  change: number;
  playedAt: string;
}

// Matchmaking: the rating gap two players may have grows the longer either has waited.
const START_GAP = 100;
const GAP_PER_SECOND = 15;

export function allowedGap(waitedMs: number): number {
  return START_GAP + (GAP_PER_SECOND * waitedMs) / 1000;
}

export interface QueueEntry {
  id: string;
  rating: number;
  // ms since some fixed point, as `now`
  since: number;
}

// Pairs from the queue: the longest waiting first, each with the closest rating their gap
// allows. Returns ids by pair.
export function pairQueue(queue: readonly QueueEntry[], now: number): [string, string][] {
  const waiting = queue.toSorted((a, b) => a.since - b.since);
  const paired = new Set<string>();
  const pairs: [string, string][] = [];
  for (const player of waiting) {
    if (paired.has(player.id)) continue;
    let best: QueueEntry | null = null;
    for (const other of waiting) {
      if (other.id === player.id || paired.has(other.id)) continue;
      const gap = Math.abs(other.rating - player.rating);
      const allowed = Math.max(allowedGap(now - player.since), allowedGap(now - other.since));
      if (gap > allowed) continue;
      if (!best || gap < Math.abs(best.rating - player.rating)) best = other;
    }
    if (best) {
      paired.add(player.id).add(best.id);
      pairs.push([player.id, best.id]);
    }
  }
  return pairs;
}
