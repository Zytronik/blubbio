import { SPRINT_LEADERBOARD_SIZE, type SprintLeaderboardEntry, isRecord } from '@blubbio/shared';

// A guest's won sprints stay in this browser only: they never reach the leaderboards.
const KEY = 'blubbio.sprints';

type GuestSprint = Pick<SprintLeaderboardEntry, 'time' | 'shotsPerSecond' | 'achievedAt'>;

function isGuestSprint(value: unknown): value is GuestSprint {
  return (
    isRecord(value) &&
    typeof value['time'] === 'number' &&
    typeof value['shotsPerSecond'] === 'number' &&
    typeof value['achievedAt'] === 'string'
  );
}

// Fastest first
export function loadGuestSprints(): GuestSprint[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter(isGuestSprint) : [];
  } catch {
    return [];
  }
}

// Returns the best time before this one, `null` for the first.
export function saveGuestSprint(sprint: GuestSprint): number | null {
  const sprints = loadGuestSprints();
  const previousBest = sprints[0]?.time ?? null;
  const kept = [...sprints, sprint]
    .toSorted((a, b) => a.time - b.time)
    .slice(0, SPRINT_LEADERBOARD_SIZE);
  try {
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Storage off: the time shows in the results, nothing more.
  }
  return previousBest;
}
