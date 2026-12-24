import { expect, waitFor, within } from 'storybook/test';

const GAME_LOADED = { timeout: 15_000 };

export async function expectNameBelowBoard(area: HTMLElement, name: string): Promise<void> {
  await waitFor(() => expect(area.querySelector('canvas')).not.toBeNull(), GAME_LOADED);
  const board = area.querySelector('canvas')?.getBoundingClientRect();
  const shown = within(area).getByText(name).getBoundingClientRect();
  await expect(shown.top).toBeGreaterThanOrEqual(board?.bottom ?? Infinity);
  await expect(shown.bottom).toBeLessThanOrEqual(window.innerHeight);
}
