import { Injectable, inject, signal } from '@angular/core';
import { BoardRenderer } from '@blubbio/visuals';
import { AudioService } from '../audio/audio.service';
import { readPalette } from './palette';

export const GAME_NOT_LOADED = "The game couldn't load. Check your connection and reload the page.";

// Sounds that take longer than this don't hold the game up.
const SOUNDS_WAIT_MS = 8000;

// What a game needs before its countdown: Pixi, the boards' font and the sounds. Loaded once.
@Injectable({ providedIn: 'root' })
export class GameLoader {
  private readonly audio = inject(AudioService);
  private loading: Promise<void> | null = null;
  readonly loaded = signal(false);

  load(): Promise<void> {
    this.loading ??= this.loadAll().then(
      () => this.loaded.set(true),
      (error: unknown) => {
        // The next game tries again.
        this.loading = null;
        throw error;
      },
    );
    return this.loading;
  }

  // A board on the stage, once everything has loaded
  async board(stage: HTMLElement): Promise<BoardRenderer> {
    await this.load();
    return BoardRenderer.create(stage, readPalette(stage));
  }

  private async loadAll(): Promise<void> {
    const { font } = readPalette(document.documentElement);
    const sounds = Promise.race([
      this.audio.preload(),
      new Promise<void>((resolve) => setTimeout(resolve, SOUNDS_WAIT_MS)),
    ]);
    await Promise.all([BoardRenderer.preload(), document.fonts.load(`900 16px ${font}`), sounds]);
  }
}
