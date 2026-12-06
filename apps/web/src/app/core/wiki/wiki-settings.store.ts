import { Injectable, inject, signal } from '@angular/core';
import type { GameSettings } from '@blubbio/game';
import { type GameMode, type Variant, fillWiki, wikiSettings } from '@blubbio/shared';
import { GameSettingsApiService } from '../game/game-settings-api.service';
import { WIKI_PAGES } from './wiki-pages';

const keyOf = (mode: GameMode, variant: Variant): string => `${mode}/${variant}`;

// The live settings the wiki's pages name, loaded once, so a page says what the game plays now.
@Injectable({ providedIn: 'root' })
export class WikiSettingsStore {
  private readonly api = inject(GameSettingsApiService);
  private readonly loaded = signal<ReadonlyMap<string, GameSettings>>(new Map());

  constructor() {
    const named = new Map(
      WIKI_PAGES.flatMap(({ markdown }) => wikiSettings(markdown)).map((setting) => [
        keyOf(setting.mode, setting.variant),
        setting,
      ]),
    );
    for (const [key, { mode, variant }] of named) void this.load(key, mode, variant);
  }

  // Reads the loaded settings, so a computed that fills a page fills it again once they arrive.
  fill(markdown: string): string {
    const loaded = this.loaded();
    return fillWiki(markdown, (mode, variant) => loaded.get(keyOf(mode, variant)) ?? null);
  }

  private async load(key: string, mode: GameMode, variant: Variant): Promise<void> {
    try {
      const { settings } = await this.api.current(mode, variant);
      this.loaded.update((loaded) => new Map(loaded).set(key, settings));
    } catch {
      // The page shows "…" for these values; the rest of it still reads.
    }
  }
}
