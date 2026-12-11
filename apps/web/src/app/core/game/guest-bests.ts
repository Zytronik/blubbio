import {
  SOLO_LEADERBOARD_SIZE,
  SOLO_RANKING,
  type SoloLeaderboardEntry,
  type SoloMode,
  isRecord,
} from '@blubbio/shared';
import { readJson, writeJson } from '../storage/storage';

const KEYS: Readonly<Record<SoloMode, string>> = {
  sprint: 'blubbio.sprints',
  highscore: 'blubbio.highscores',
  survival: 'blubbio.survivals',
};

type GuestBest = Pick<
  SoloLeaderboardEntry,
  'result' | 'shotsPerSecond' | 'headStart' | 'achievedAt'
> & { seasonId?: number };

function parse(value: unknown): GuestBest | null {
  if (!isRecord(value)) return null;
  const { shotsPerSecond, achievedAt, seasonId, headStart = 0 } = value;
  const result = value['result'] ?? value['time'];
  const valid =
    typeof result === 'number' &&
    typeof shotsPerSecond === 'number' &&
    typeof achievedAt === 'string' &&
    (seasonId === undefined || typeof seasonId === 'number') &&
    typeof headStart === 'number';
  if (!valid) return null;
  return { result, shotsPerSecond, achievedAt, seasonId, headStart };
}

function loadAll(mode: SoloMode): GuestBest[] {
  const stored = readJson(KEYS[mode]);
  return Array.isArray(stored) ? stored.flatMap((value) => parse(value) ?? []) : [];
}

function byResult(mode: SoloMode): (a: GuestBest, b: GuestBest) => number {
  const order = SOLO_RANKING[mode] === 'lowest' ? 1 : -1;
  return (a, b) => (a.result - b.result) * order;
}

export function loadGuestBests(
  mode: SoloMode,
  season: number,
  firstSeason: number | null,
): GuestBest[] {
  return loadAll(mode)
    .filter((best) => (best.seasonId ?? firstSeason) === season)
    .toSorted(byResult(mode))
    .slice(0, SOLO_LEADERBOARD_SIZE);
}

export function saveGuestBest(mode: SoloMode, best: Required<GuestBest>): number | null {
  const all = loadAll(mode);
  const season = all.filter((saved) => saved.seasonId === best.seasonId);
  const previousBest = season[0]?.result ?? null;
  const kept = [...season, best].toSorted(byResult(mode)).slice(0, SOLO_LEADERBOARD_SIZE);
  const others = all.filter((saved) => saved.seasonId !== best.seasonId);
  writeJson(KEYS[mode], [...others, ...kept]);
  return previousBest;
}
