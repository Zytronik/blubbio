import { signal, type WritableSignal } from '@angular/core';
import type { GameEvent, GameState } from '@blubbio/game';
import type { BoardRenderer } from '@blubbio/visuals';
import type { AudioService } from '../audio/audio.service';
import { frameLoop } from '../time/timers';
import { eventSounds } from './game-sounds';

// What a screen shows in one frame, by renderer
export interface BoardsFrame {
  boards: readonly (GameState | undefined)[];
  // The game time (ms) each board shows
  times: readonly number[];
  events: readonly (GameEvent[] | undefined)[];
  // The board whose sounds play; null: none
  followed: number | null;
  // Followed, but quiet for now (paused, or too fast for sounds)
  muted: boolean;
}

// Draws every frame `frame` gives until stopped; a null frame draws nothing. The renderers stay
// the caller's to destroy.
export function drawBoards(
  audio: AudioService,
  renderers: readonly BoardRenderer[],
  frame: (now: number) => BoardsFrame | null,
): () => void {
  let heard: { index: number; board: GameState } | null = null;
  return frameLoop((now) => {
    const shown = frame(now);
    if (!shown) return;
    renderers.forEach((renderer, i) => {
      const board = shown.boards[i];
      if (board) renderer.render(board, shown.times[i] ?? board.t, now, shown.events[i] ?? []);
    });
    const index = shown.followed;
    const board = index === null ? undefined : shown.boards[index];
    if (index === null || !board) {
      heard = null;
      return;
    }
    if (heard?.index === index && !shown.muted) {
      for (const sound of eventSounds(shown.events[index] ?? [], heard.board, board)) {
        audio.play(sound);
      }
    }
    heard = { index, board };
  });
}

function sameItems<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i]);
}

// The text over each board ("3", "KO"), set every frame but only changed when it differs
export function boardBanners(): WritableSignal<readonly (string | null)[]> {
  return signal<readonly (string | null)[]>([], { equal: sameItems });
}
