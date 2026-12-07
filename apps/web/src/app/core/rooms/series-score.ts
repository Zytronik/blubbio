import type { Room } from '@blubbio/shared';

export interface MatchScore {
  wins: number[];
  firstTo: number;
  over: boolean;
}

export function seriesScore(room: Room | null): MatchScore | null {
  if (!room?.series || room.settings.firstTo === 1) return null;
  const { wins } = room.series;
  return { wins, firstTo: room.settings.firstTo, over: room.status === 'waiting' };
}

export function scoreLine(parts: readonly (string | number)[]): string {
  return parts.join(' – ');
}
