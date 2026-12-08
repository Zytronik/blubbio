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
  muted: boolean;
}

export function drawBoards(
  audio: AudioService,
  renderers: readonly BoardRenderer[],
  frame: (now: number) => BoardsFrame | null,
): () => void {
  let heard: readonly (GameState | undefined)[] = [];
  let pending: { sound: Sfx; at: number }[] = [];
  return frameLoop((now) => {
    const shown = frame(now);
    if (!shown) return;
    renderers.forEach((renderer, i) => {
      const board = shown.boards[i];
      if (board) renderer.render(board, shown.times[i] ?? board.t, now, shown.events[i] ?? []);
    });
    if (shown.muted) pending = [];
    else {
      shown.boards.forEach((board, i) => {
        const before = heard[i];
        if (!board || !before) return;
        for (const { sound, delay } of eventSounds(shown.events[i] ?? [], before, board)) {
          pending.push({ sound, at: now + delay });
        }
      });
    }
    heard = shown.boards;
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
