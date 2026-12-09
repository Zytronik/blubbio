import { Injectable, inject, signal } from '@angular/core';
import { BoardRenderer, type Palette } from '@blubbio/visuals';
import { AudioService } from '../audio/audio.service';
import { SettingsStore } from '../settings/settings.store';
import { readFont, readPalette } from './palette';

export const GAME_NOT_LOADED = "The game couldn't load. Check your connection and reload the page.";

const SOUNDS_WAIT_MS = 8000;

@Injectable({ providedIn: 'root' })
export class GameLoader {
  private readonly audio = inject(AudioService);
  private readonly settings = inject(SettingsStore);
  private loading: Promise<void> | null = null;
  readonly loaded = signal(false);

  load(): Promise<void> {
    this.loading ??= this.loadAll().then(
      () => this.loaded.set(true),
      (error: unknown) => {
        this.loading = null;
        throw error;
      },
    );
    return this.loading;
  }

  async board(stage: HTMLElement): Promise<BoardRenderer> {
    await this.load();
    return BoardRenderer.create(stage, this.palette(stage));
  }

  palette(stage: HTMLElement): Palette {
    return readPalette(stage, this.settings.settings().bubbles);
  }

  private async loadAll(): Promise<void> {
    const font = readFont();
    const sounds = Promise.race([
      this.audio.preload(),
      new Promise<void>((resolve) => setTimeout(resolve, SOUNDS_WAIT_MS)),
    ]);
    await Promise.all([BoardRenderer.preload(), document.fonts.load(`900 16px ${font}`), sounds]);
  }
}
