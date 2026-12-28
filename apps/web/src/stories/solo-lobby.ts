import type { Season, SoloMode } from '@blubbio/shared';
import type { StoryObj } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import { GUEST_BEST_KEYS, saveGuestBest } from '../app/core/game/guest-bests';
import { removeStored } from '../app/core/storage/storage';
import { smallestGap } from './galaxy';

type Play = NonNullable<StoryObj['play']>;

export function rightOf(element: Element): number {
  return element.getBoundingClientRect().right;
}

export const showsEveryRun =
  (heading: string, runs = 10): Play =>
  async ({ canvas, canvasElement }) => {
    const list = await canvas.findByRole('list', { name: heading });
    const back = canvas.getByRole('link', { name: 'Back' });
    const you = canvasElement.querySelector('[aria-current]') ?? list;
    await waitFor(async () => {
      const { bottom } = list.getBoundingClientRect();
      const inView = within(list)
        .getAllByRole('listitem')
        .filter((run) => run.getBoundingClientRect().bottom <= bottom + 1);
      await expect(inView).toHaveLength(runs);
      await expect(list.scrollHeight).toBeLessThanOrEqual(list.clientHeight + 1);
      await expect(smallestGap([you, back])).toBeGreaterThan(10);
    });
  };

export const showsRowsToCome: Play = async ({ canvas, canvasElement }) => {
  await canvas.findByRole('status', { name: 'Loading the leaderboard' });
  await expect(canvas.queryByRole('listitem')).toBeNull();
  const rows = [...canvasElement.querySelectorAll('app-runs-to-come > * > * > *')];
  await expect(rows).toHaveLength(10);
  for (const row of rows) {
    const { backgroundColor, borderWidth } = getComputedStyle(row);
    await expect(backgroundColor !== 'rgba(0, 0, 0, 0)' || borderWidth !== '0px').toBe(true);
    await expect(row.getBoundingClientRect().height).toBeGreaterThan(20);
  }
};

export const cannotPlay: Play = async ({ canvas }) => {
  await canvas.findByText('simitomorrow');
  await expect(canvas.queryByRole('button', { name: 'play' })).toBeNull();
  await expect(canvas.queryByText('enter play')).toBeNull();
};

export function withGuestBest(mode: SoloMode, seasons: readonly Season[]): () => () => void {
  const forget = (): void => removeStored(GUEST_BEST_KEYS[mode]);
  return () => {
    forget();
    saveGuestBest(mode, {
      result: 62_500,
      shotsPerSecond: 1.4,
      maxCombo: 7,
      bubblesCleared: 180,
      headStart: 0,
      achievedAt: '2026-07-01T10:00:00.000Z',
      seasonId: seasons[0]?.id ?? 1,
    });
    return forget;
  };
}
