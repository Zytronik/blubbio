import { signal, type WritableSignal } from '@angular/core';
import type { GameEvent, GameState } from '@blubbio/game';
import type { BoardRenderer } from '@blubbio/visuals';
import type { AudioService } from '../audio/audio.service';
import type { Sfx } from '../audio/sounds';
import { frameLoop } from '../time/timers';
import { eventSounds } from './game-sounds';

export interface BoardsFrame {
  boards: readonly (GameState | undefined)[];
  times: readonly number[];
  events: readonly (GameEvent[] | undefined)[];
  followed: number | null;
  muted: boolean;
}

export function drawBoards(
  audio: AudioService,
  renderers: readonly BoardRenderer[],
  frame: (now: number) => BoardsFrame | null,
): () => void {
  let heard: { index: number; board: GameState } | null = null;
  let pending: { sound: Sfx; at: number }[] = [];
  return frameLoop((now) => {
    const shown = frame(now);
    if (!shown) return;
    renderers.forEach((renderer, i) => {
      const board = shown.boards[i];
      if (board) renderer.render(board, shown.times[i] ?? board.t, now, shown.events[i] ?? []);
    });
    const index = shown.followed;
    const board = index === null ? undefined : shown.boards[index];
    if (index === null || !board || shown.muted || heard?.index !== index) pending = [];
    if (index === null || !board) {
      heard = null;
      return;
    }
    if (heard?.index === index && !shown.muted) {
      for (const { sound, delay } of eventSounds(shown.events[index] ?? [], heard.board, board)) {
        pending.push({ sound, at: now + delay });
      }
    }
    heard = { index, board };
    const due = pending.filter(({ at }) => at <= now);
    pending = pending.filter(({ at }) => at > now);
    for (const { sound } of due) audio.play(sound);
  });
}

function sameItems<T>(a: readonly T[], b: readonly T[]): boolean {
  return a.length === b.length && a.every((item, i) => item === b[i]);
}

export function boardBanners(): WritableSignal<readonly (string | null)[]> {
  return signal<readonly (string | null)[]>([], { equal: sameItems });
}
