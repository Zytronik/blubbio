import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { type DiscordActivity, discordActivity } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ActiveGameService } from '../game/active-game.service';
import { GAME_MODE_NAMES } from '../game/mode-names';
import { RoomsStore } from '../rooms/rooms.store';
import { readText, removeStored, writeText } from '../storage/storage';
import { Delay } from '../time/timers';

const APPLICATION_ID = '1585296008105951296';
const HIDDEN_KEY = 'blubbio.hiddenFromDiscord';
const SETTLE_MS = 1000;

declare global {
  interface Window {
    blubbioDiscord?: (applicationId: string, activity: DiscordActivity | null) => void;
  }
}

function isSameActivity(a: DiscordActivity | null, b: DiscordActivity | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function canShowOnDiscord(): boolean {
  return window.blubbioDiscord !== undefined;
}

@Injectable({ providedIn: 'root' })
export class DiscordStatus {
  private readonly auth = inject(AuthStore);
  private readonly rooms = inject(RoomsStore);
  private readonly activeGame = inject(ActiveGameService);
  private readonly sending = new Delay();
  private readonly wanted = signal(readText(HIDDEN_KEY) === null);
  readonly shown = this.wanted.asReadonly();

  private readonly activity = computed(
    () => {
      if (!this.auth.isAuthenticated() || !this.wanted()) return null;
      const game = this.activeGame.game();
      const running = game && {
        modeName: GAME_MODE_NAMES[game.mode],
        startedAt: game.startedAt,
      };
      return discordActivity(this.rooms.room(), running, location.origin);
    },
    { equal: isSameActivity },
  );

  constructor() {
    effect(() => {
      const activity = this.activity();
      this.sending.run(SETTLE_MS, () => window.blubbioDiscord?.(APPLICATION_ID, activity));
    });
  }

  show(shown: boolean): void {
    this.wanted.set(shown);
    if (shown) removeStored(HIDDEN_KEY);
    else writeText(HIDDEN_KEY, 'yes');
  }
}
