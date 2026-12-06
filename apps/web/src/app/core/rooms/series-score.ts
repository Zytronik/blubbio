import type { Room } from '@blubbio/shared';

export interface MatchScore {
  wins: number[];
  firstTo: number;
  // The last round: no next one follows.
  over: boolean;
}

// A room's match so far, for the versus view; none for a match of one round
export function seriesScore(room: Room | null): MatchScore | null {
  if (!room?.series || room.settings.firstTo === 1) return null;
  const { wins } = room.series;
  return { wins, firstTo: room.settings.firstTo, over: room.status === 'waiting' };
}
