import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { RankedMatchFound, RankedQueueStatus, RankedResult } from '@blubbio/shared';
import { ActiveGameService } from '../game/active-game.service';
import { formatClock } from '../game/format-time';
import { GAME_NOT_LOADED, GameLoader } from '../game/game-loader';
import { ProfileService } from '../profiles/profile.service';
import { ANSWER_TIMEOUT_MS, NO_ANSWER, SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { ToastStore } from '../toasts/toast.store';

const TICK_MS = 1000;

// The player's place in the ranked queue and their match once it's found, wherever they are:
// a solo game played while waiting ends for it.
@Injectable({ providedIn: 'root' })
export class RankedStore {
  private readonly socket = inject(SocketService).socket;
  private readonly toasts = inject(ToastStore);
  private readonly settings = inject(SettingsStore);
  private readonly loader = inject(GameLoader);
  private readonly activeGame = inject(ActiveGameService);
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileService);

  // `performance.now()` when the player joined the queue; null while they're not in it
  private readonly queuedAt = signal<number | null>(null);
  private readonly now = signal(performance.now());
  readonly queued = computed(() => this.queuedAt() !== null);
  // "0:42"
  readonly waited = computed(() => {
    const since = this.queuedAt();
    return since === null ? null : formatClock(Math.max(0, this.now() - since));
  });
  readonly joining = signal(false);
  // The ranked page is open: it shows the queue itself.
  readonly watching = signal(false);
  readonly status = signal<RankedQueueStatus | null>(null);
  // From the screen before the match until the player is done with it
  readonly found = signal<RankedMatchFound | null>(null);
  readonly result = signal<RankedResult | null>(null);

  constructor() {
    this.socket.on('ranked:status', (status) => this.status.set(status));
    this.socket.on('ranked:found', (found) => {
      this.queuedAt.set(null);
      this.result.set(null);
      this.found.set(found);
      this.activeGame.stop();
      void this.router.navigateByUrl('/multi/ranked');
    });
    this.socket.on('ranked:result', (result) => {
      this.result.set(result);
      // Both profiles show the ratings that just moved.
      for (const player of this.found()?.players ?? []) this.profiles.forget(player.username);
    });
    const ticker = setInterval(() => {
      if (this.queuedAt() !== null) this.now.set(performance.now());
    }, TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(ticker));
  }

  async watch(): Promise<void> {
    this.watching.set(true);
    try {
      const { waited, ...status } = await this.socket
        .timeout(ANSWER_TIMEOUT_MS)
        .emitWithAck('ranked:watch');
      this.status.set(status);
      this.queuedAt.set(waited === null ? null : performance.now() - waited);
    } catch {
      // The counts stay unknown; the queue still works.
    }
  }

  unwatch(): void {
    this.watching.set(false);
    this.socket.emit('ranked:unwatch');
  }

  // Loads the game first, so a match found starts on time.
  async join(): Promise<void> {
    this.joining.set(true);
    try {
      await this.loader.load();
      const result = await this.socket
        .timeout(ANSWER_TIMEOUT_MS)
        .emitWithAck('ranked:join', { handling: this.settings.settings().handling });
      if (!result.ok) {
        this.toasts.error(result.error);
        return;
      }
      this.done();
      this.queuedAt.set(performance.now());
      this.now.set(performance.now());
    } catch {
      this.toasts.error(this.loader.loaded() ? NO_ANSWER : GAME_NOT_LOADED);
    } finally {
      this.joining.set(false);
    }
  }

  leave(): void {
    this.socket.emit('ranked:leave');
    this.queuedAt.set(null);
  }

  // Done with the match and its result
  done(): void {
    this.found.set(null);
    this.result.set(null);
  }
}
