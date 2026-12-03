import type { SprintLeaderboard, SprintLeaderboardEntry } from '@blubbio/shared';

export class SprintLeaderboardEntryResponse implements SprintLeaderboardEntry {
  /** 1 is first */
  rank: number;
  username: string;
  avatarUrl: string | null;
  /** Ms */
  time: number;
  shotsPerSecond: number;
  /** ISO 8601 */
  achievedAt: string;
}

export class SprintLeaderboardResponse implements SprintLeaderboard {
  /** The best players' best times, fastest first */
  entries: SprintLeaderboardEntryResponse[];
  /** The asking player's own best when it's not among the entries; `null` without one */
  you: SprintLeaderboardEntryResponse | null;
}
