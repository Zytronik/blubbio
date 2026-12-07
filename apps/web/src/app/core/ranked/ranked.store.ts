import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { RankedMatchFound, RankedQueueStatus, RankedResult } from '@blubbio/shared';
import { ActiveGameService } from '../game/active-game.service';
import { formatClock } from '../game/format-time';
import { GAME_NOT_LOADED, GameLoader } from '../game/game-loader';
import { ProfileService } from '../profiles/profile.service';
import { ANSWER_TIMEOUT_MS, NO_ANSWER, SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { ticker } from '../time/timers';
import { ToastStore } from '../toasts/toast.store';
import type { PerformanceTime } from '../time/performance-time';

const TICK_MS = 1000;

@Injectable({ providedIn: 'root' })
export class RankedStore {
  private readonly socket = inject(SocketService).socket;
  private readonly toasts = inject(ToastStore);
  private readonly settings = inject(SettingsStore);
  private readonly loader = inject(GameLoader);
  private readonly activeGame = inject(ActiveGameService);
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileService);

  private readonly queuedAt = signal<PerformanceTime | null>(null);
  private readonly now = ticker(TICK_MS);
  readonly queued = computed(() => this.queuedAt() !== null);
  readonly waited = computed(() => {
    const since = this.queuedAt();
    return since === null ? null : formatClock(Math.max(0, this.now() - since));
  });
  readonly joining = signal(false);
  readonly watching = signal(false);
  readonly status = signal<RankedQueueStatus | null>(null);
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
      for (const player of this.found()?.players ?? []) this.profiles.forget(player.username);
    });
  }

  async watch(): Promise<void> {
    this.watching.set(true);
    try {
      const { waited, ...status } = await this.socket
        .timeout(ANSWER_TIMEOUT_MS)
        .emitWithAck('ranked:watch');
      this.status.set(status);
      this.queuedAt.set(waited === null ? null : performance.now() - waited);
    } catch {}
  }

  unwatch(): void {
    this.watching.set(false);
    this.socket.emit('ranked:unwatch');
  }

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

  done(): void {
    this.found.set(null);
    this.result.set(null);
  }
}
