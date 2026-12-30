import type { PlayStats } from '@blubbio/game';
import { type SoloLeaderboardEntry, type SoloMode, isBetterResult } from './games';
import type { RankedPace, RankedStanding } from './ranked';
import type { IsoTime } from './units';

export type ProfileImageKind = 'avatar' | 'banner';

export const PROFILE_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export function profileImageError(type: string, bytes: number): string | null {
  if (!PROFILE_IMAGE_TYPES.includes(type)) return 'Images can be JPEG, PNG or WebP.';
  if (bytes > PROFILE_IMAGE_MAX_BYTES) return 'Images can be up to 2 MB.';
  return null;
}

export interface PublicProfile {
  username: string;
  isAdmin: boolean;
  avatarUrl: string | null;
  bannerUrl: string | null;
  joinedAt: string;
  ranked: RankedStanding | null;
}

export interface ProfileBest extends Pick<SoloLeaderboardEntry, 'result'> {
  globalPlace: number;
  nationalPlace: number | null;
}

export interface ProfileRecords {
  bests: Record<SoloMode, ProfileBest | null>;
  playtimeMs: number;
  country: string | null;
}

export interface PlayTotals {
  games: number;
  playtimeMs: number;
  shots: number;
  cleared: number;
  wallBounces: number;
  perfectClears: number;
  maxCombo: number;
  largestClear: number;
  attack: number;
}

export interface Contenders {
  players: number;
  nationalPlayers: number | null;
}

export interface ProfileRun
  extends ProfileBest, Contenders, Pick<SoloLeaderboardEntry, 'achievedAt' | 'replayGameId'> {
  country: string | null;
  stats: PlayStats;
}

export interface DatedValue {
  at: IsoTime;
  value: number;
}

export interface SoloStats {
  season: number;
  totals: PlayTotals;
  best: ProfileRun | null;
  average: number | null;
  records: DatedValue[];
}

export interface RankedStats extends Contenders {
  standing: RankedStanding | null;
  totals: PlayTotals;
  ratings: DatedValue[];
  places: DatedValue[];
  highest: number | null;
  leader: number | null;
  streak: number;
}

export interface ProfileStats {
  country: string | null;
  totals: PlayTotals;
  solo: Record<SoloMode, SoloStats>;
  ranked: RankedStats;
}

export function paceOf({
  shots,
  attack,
  playtimeMs,
}: Pick<PlayTotals, 'shots' | 'attack' | 'playtimeMs'>): RankedPace {
  if (playtimeMs === 0) return { bubblesPerSecond: null, attackPerMinute: null };
  return {
    bubblesPerSecond: (shots / playtimeMs) * 1000,
    attackPerMinute: (attack / playtimeMs) * 60_000,
  };
}

export function ratingsBefore(rating: number, changes: readonly number[]): number[] {
  return changes.reduceRight<number[]>(
    (ratings, change) => [(ratings[0] ?? rating) - change, ...ratings],
    [rating],
  );
}

export interface RatingHistory {
  rating: number;
  changes: readonly number[];
  rankedFrom: number;
  rankedUntil: number;
}

export function placesOver(
  times: readonly number[],
  own: Pick<RatingHistory, 'rating' | 'changes'>,
  others: readonly RatingHistory[],
): DatedValue[] {
  const rivals = others.map((other) => ({
    ...other,
    ratings: ratingsBefore(other.rating, other.changes),
  }));
  const places: DatedValue[] = [];
  ratingsBefore(own.rating, own.changes).forEach((rating, index) => {
    const time = times[index];
    if (time === undefined) return;
    const ahead = rivals.filter(
      ({ ratings, rankedFrom, rankedUntil }) =>
        rankedFrom <= time && time < rankedUntil && (ratings[index] ?? 0) > rating,
    );
    const value = ahead.length + 1;
    if (places.at(-1)?.value !== value) places.push({ at: new Date(time).toISOString(), value });
  });
  return places;
}

export function recordsOf(mode: SoloMode, runs: readonly DatedValue[]): DatedValue[] {
  const records: DatedValue[] = [];
  for (const run of runs) {
    const best = records.at(-1);
    if (!best || isBetterResult(mode, run.value, best.value)) records.push(run);
  }
  return records;
}

export function streakOf(won: readonly boolean[]): number {
  const last = won.at(-1);
  if (last === undefined) return 0;
  const length = won.length - 1 - won.lastIndexOf(!last);
  return last ? length : -length;
}
