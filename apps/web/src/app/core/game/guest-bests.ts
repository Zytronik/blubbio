import { MOD_IDS, type ModId } from '@blubbio/game';
import {
  SOLO_LEADERBOARD_SIZE,
  SOLO_RANKING,
  type SoloLeaderboardEntry,
  type SoloMode,
  isOneOf,
  isRecord,
} from '@blubbio/shared';

// A guest's finished runs stay in this browser only: they never reach the leaderboards.
const KEYS: Readonly<Record<SoloMode, string>> = {
  sprint: 'blubbio.sprints',
  highscore: 'blubbio.highscores',
  survival: 'blubbio.survivals',
};

// `settingsId`: the season. Sprints saved before seasons have none: they're the first season's.
export type GuestBest = Pick<
  SoloLeaderboardEntry,
  'result' | 'shotsPerSecond' | 'mods' | 'headStart' | 'achievedAt'
> & { settingsId?: number };

// Sprints saved before highscore kept their time as `time`, and had no mods. Runs saved before
// survival had no head start.
function parse(value: unknown): GuestBest | null {
  if (!isRecord(value)) return null;
  const { shotsPerSecond, achievedAt, settingsId, mods = [], headStart = 0 } = value;
  const result = value['result'] ?? value['time'];
  const valid =
    typeof result === 'number' &&
    typeof shotsPerSecond === 'number' &&
    typeof achievedAt === 'string' &&
    (settingsId === undefined || typeof settingsId === 'number') &&
    typeof headStart === 'number' &&
    Array.isArray(mods) &&
    mods.every((mod) => isOneOf(MOD_IDS, mod));
  if (!valid) return null;
  return { result, shotsPerSecond, achievedAt, settingsId, mods: mods as ModId[], headStart };
}

function loadAll(mode: SoloMode): GuestBest[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEYS[mode]) ?? '[]');
    return Array.isArray(parsed) ? parsed.flatMap((value) => parse(value) ?? []) : [];
  } catch {
    return [];
  }
}

// Best first
export function loadGuestBests(
  mode: SoloMode,
  season: number,
  firstSeason: number | null,
): GuestBest[] {
  return loadAll(mode).filter((best) => (best.settingsId ?? firstSeason) === season);
}

// Returns the season's best before this one, `null` for the first.
export function saveGuestBest(mode: SoloMode, best: Required<GuestBest>): number | null {
  const all = loadAll(mode);
  const season = all.filter((saved) => saved.settingsId === best.settingsId);
  const previousBest = season[0]?.result ?? null;
  const order = SOLO_RANKING[mode] === 'lowest' ? 1 : -1;
  const kept = [...season, best]
    .toSorted((a, b) => (a.result - b.result) * order)
    .slice(0, SOLO_LEADERBOARD_SIZE);
  const others = all.filter((saved) => saved.settingsId !== best.settingsId);
  try {
    localStorage.setItem(KEYS[mode], JSON.stringify([...others, ...kept]));
  } catch {
    // Storage off: the result shows, nothing more.
  }
  return previousBest;
}
