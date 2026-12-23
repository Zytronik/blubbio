import { Injectable, inject, signal } from '@angular/core';
import { BoardRenderer, type Palette } from '@blubbio/visuals';
import { AudioService } from '../audio/audio.service';
import { stylesLoaded } from '../loading/styles-loaded';
import { SettingsStore } from '../settings/settings.store';
import { wait } from '../time/timers';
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
    const sounds = Promise.race([this.audio.preload(), wait(SOUNDS_WAIT_MS)]);
    const board = BoardRenderer.preload();
    const font = stylesLoaded().then(() => document.fonts.load(`900 16px ${readFont()}`));
    await Promise.all([board, font, sounds]);
  }
}
