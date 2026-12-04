import type { PlayStats } from '@blubbio/game';

export interface StatRow {
  label: string;
  value: string | number;
}

// The same rows on the sprint results, the versus results and in replays.
export function statRows(stats: PlayStats, { versus }: { versus: boolean }): StatRow[] {
  const { clears, bounceClears } = stats;
  return [
    { label: 'Shots per second', value: stats.shotsPerSecond.toFixed(2) },
    ...(versus
      ? [
          { label: 'Attack', value: stats.attack },
          { label: 'Garbage received', value: stats.garbageReceived },
        ]
      : []),
    { label: 'Bubbles cleared', value: stats.cleared + stats.dropped },
    { label: 'Shots', value: stats.shots },
    { label: 'Largest clear', value: stats.largestClear },
    {
      label: 'Clears of 3 / 4 / 5+',
      value: `${clears.three} / ${clears.four} / ${clears.fiveOrMore}`,
    },
    {
      label: 'Wall bounce clears of 3 / 4 / 5+',
      value: `${bounceClears.three} / ${bounceClears.four} / ${bounceClears.fiveOrMore}`,
    },
    { label: 'Wall bounces', value: stats.wallBounces },
    { label: 'Best combo', value: stats.maxCombo },
    { label: 'Perfect clears', value: stats.perfectClears },
  ];
}
