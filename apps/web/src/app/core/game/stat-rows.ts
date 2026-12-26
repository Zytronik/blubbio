import { type ClearCounts, type PlayStats, addCounts } from '@blubbio/game';
import { type GameMode, countCleared } from '@blubbio/shared';
import { formatPoints } from './format-result';

export interface StatRow {
  label: string;
  value: string | number;
}

function bySize({ three, four, fiveOrMore }: ClearCounts): string {
  return `${three} / ${four} / ${fiveOrMore}`;
}

export function statRows(stats: PlayStats, mode: GameMode): StatRow[] {
  const { clears, bounceClears } = stats;
  return [
    ...(mode === 'highscore' ? [{ label: 'Points', value: formatPoints(stats.score) }] : []),
    ...(mode === 'highscore' || mode === 'survival'
      ? [{ label: 'Level reached', value: stats.level }]
      : []),
    { label: 'Bubbles per second', value: stats.shotsPerSecond.toFixed(2) },
    ...(mode === 'versus'
      ? [
          { label: 'Attack', value: stats.attack },
          { label: 'Garbage received', value: stats.garbageReceived },
        ]
      : []),
    { label: 'Bubbles cleared', value: countCleared(stats) },
    { label: 'Shots', value: stats.shots },
    { label: 'Largest clear', value: stats.largestClear },
    { label: 'Clears of 3 / 4 / 5+', value: bySize(addCounts(clears, bounceClears)) },
    { label: 'Wall bounce clears of 3 / 4 / 5+', value: bySize(bounceClears) },
    { label: 'Wall bounces', value: stats.wallBounces },
    { label: 'Best combo', value: stats.maxCombo },
    { label: 'Perfect clears', value: stats.perfectClears },
  ];
}
