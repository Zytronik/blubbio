import type { RankedPace, RankedStanding } from '@blubbio/shared';

const NONE_YET = '–';

export function winRate({ won, played }: Pick<RankedStanding, 'won' | 'played'>): string {
  return played > 0 ? `${Math.round((won / played) * 100)}%` : NONE_YET;
}

export function averageBps({ bubblesPerSecond }: RankedPace): string {
  return bubblesPerSecond?.toFixed(2) ?? NONE_YET;
}

export function averageApm({ attackPerMinute }: RankedPace): string {
  return attackPerMinute?.toFixed(0) ?? NONE_YET;
}
