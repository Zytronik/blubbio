import { SPRINT_LEADERBOARD_SIZE, type SprintLeaderboardEntry, isRecord } from '@blubbio/shared';

// A guest's won sprints stay in this browser only: they never reach the leaderboards.
const KEY = 'blubbio.sprints';

// `settingsId`: the season. Sprints saved before seasons have none: they're the first season's.
type GuestSprint = Pick<SprintLeaderboardEntry, 'time' | 'shotsPerSecond' | 'achievedAt'> & {
  settingsId?: number;
};

function isGuestSprint(value: unknown): value is GuestSprint {
  return (
    isRecord(value) &&
    typeof value['time'] === 'number' &&
    typeof value['shotsPerSecond'] === 'number' &&
    typeof value['achievedAt'] === 'string' &&
    (value['settingsId'] === undefined || typeof value['settingsId'] === 'number')
  );
}

function loadAll(): GuestSprint[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isGuestSprint) : [];
  } catch {
    return [];
  }
}

function inSeason(sprint: GuestSprint, season: number, firstSeason: number | null): boolean {
  return (sprint.settingsId ?? firstSeason) === season;
}

// Fastest first
export function loadGuestSprints(season: number, firstSeason: number | null): GuestSprint[] {
  return loadAll().filter((sprint) => inSeason(sprint, season, firstSeason));
}

// Returns the season's best time before this one, `null` for the first.
export function saveGuestSprint(sprint: Required<GuestSprint>): number | null {
  const all = loadAll();
  const season = all.filter((saved) => saved.settingsId === sprint.settingsId);
  const previousBest = season[0]?.time ?? null;
  const kept = [...season, sprint]
    .toSorted((a, b) => a.time - b.time)
    .slice(0, SPRINT_LEADERBOARD_SIZE);
  const others = all.filter((saved) => saved.settingsId !== sprint.settingsId);
  try {
    localStorage.setItem(KEY, JSON.stringify([...others, ...kept]));
  } catch {
    // Storage off: the time shows in the results, nothing more.
  }
  return previousBest;
}
