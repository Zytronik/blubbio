import { Injectable, inject, signal } from '@angular/core';
import type { GameSettings } from '@blubbio/game';
import { type GameMode, fillWiki, wikiSettings } from '@blubbio/shared';
import { GameSettingsApiService } from '../game/game-settings-api.service';
import { WIKI_PAGES } from './wiki-pages';

@Injectable({ providedIn: 'root' })
export class WikiSettingsStore {
  private readonly api = inject(GameSettingsApiService);
  private readonly loaded = signal<ReadonlyMap<GameMode, GameSettings>>(new Map());
  private readonly missing = new Set(
    WIKI_PAGES.flatMap(({ markdown }) => wikiSettings(markdown)).map(({ mode }) => mode),
  );

  constructor() {
    this.loadMissing();
  }

  loadMissing(): void {
    for (const mode of this.missing) void this.load(mode);
  }

  fill(markdown: string): string {
    const loaded = this.loaded();
    return fillWiki(markdown, (mode) => loaded.get(mode) ?? null);
  }

  private async load(mode: GameMode): Promise<void> {
    this.missing.delete(mode);
    try {
      const { settings } = await this.api.current(mode);
      this.loaded.update((loaded) => new Map(loaded).set(mode, settings));
    } catch {
      this.missing.add(mode);
    }
  }
}
