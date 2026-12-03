import type { SprintLeaderboard, SprintLeaderboardEntry } from '@blubbio/shared';

export class SprintLeaderboardEntryResponse implements SprintLeaderboardEntry {
  rank: number;
  username: string;
  avatarUrl: string | null;
  time: number;
  shotsPerSecond: number;
  achievedAt: string;
}

export class SprintLeaderboardResponse implements SprintLeaderboard {
  entries: SprintLeaderboardEntryResponse[];
  you: SprintLeaderboardEntryResponse | null;
}
