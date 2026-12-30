import {
  Injectable,
  type WritableSignal,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import type { RankedMatchFound, RankedQueueStatus, RankedResult } from '@blubbio/shared';
import { AuthStore } from '../auth/auth.store';
import { ActiveGameService } from '../game/active-game.service';
import { formatClock } from '../game/format-time';
import { GAME_NOT_LOADED, GameLoader } from '../game/game-loader';
import { ProfileFlight } from '../profiles/profile-flight';
import { ProfileService } from '../profiles/profile.service';
import { NO_ANSWER, SocketService } from '../rooms/socket.service';
import { SettingsStore } from '../settings/settings.store';
import { ticker } from '../time/timers';
import { askForSystemNotifications } from '../toasts/away-alert';
import { ToastStore } from '../toasts/toast.store';
import type { PerformanceTime } from '../time/performance-time';
import { flag, whilePending } from '../pending/pending';

const TICK_MS = 1000;

const JOIN_FAILED = "You couldn't join the queue";

@Injectable({ providedIn: 'root' })
export class RankedStore {
  private readonly auth = inject(AuthStore);
  private readonly sockets = inject(SocketService);
  private readonly socket = this.sockets.socket;
  private readonly toasts = inject(ToastStore);
  private readonly settings = inject(SettingsStore);
  private readonly loader = inject(GameLoader);
  private readonly activeGame = inject(ActiveGameService);
  private readonly router = inject(Router);
  private readonly profiles = inject(ProfileService);
  private readonly flight = inject(ProfileFlight);

  private readonly queuedAt = this.ofThisPlayer<PerformanceTime>();
  private readonly now = ticker(TICK_MS);
  readonly queued = computed(() => this.queuedAt() !== null);
  readonly waited = linkedSignal<PerformanceTime | null, string>({
    source: () => {
      const since = this.queuedAt();
      return since === null ? null : Math.max(0, this.now() - since);
    },
    computation: (waited, before) =>
      waited === null ? (before?.value ?? '') : formatClock(waited),
  }).asReadonly();
  readonly joining = signal(false);
  readonly shownOnPage = signal(false);
  private watching = false;
  readonly status = signal<RankedQueueStatus | null>(null);
  readonly found = this.ofThisPlayer<RankedMatchFound>();
  readonly result = this.ofThisPlayer<RankedResult>();

  constructor() {
    this.socket.on('connect', () => {
      if (this.watching) void this.watch();
    });
    this.socket.on('ranked:queue', (waited) =>
      this.queuedAt.set(waited === null ? null : performance.now() - waited),
    );
    this.socket.on('ranked:status', (status) => this.status.set(status));
    this.socket.on('ranked:found', (found) => {
      this.queuedAt.set(null);
      this.result.set(null);
      this.found.set(found);
      this.activeGame.stop();
      this.flight.forgetHome();
      void this.router.navigateByUrl('/multi/ranked');
      this.toasts.success(
        { icon: 'game', title: 'Ranked match found!', text: 'Your match is about to start.' },
        'high',
        '/multi/ranked',
      );
    });
    this.socket.on('ranked:result', (result) => {
      this.result.set(result);
      const me = this.auth.user();
      if (me) this.profiles.forget(me.username);
      for (const player of this.found()?.players ?? []) this.profiles.forget(player.username);
    });
  }

  async watch(): Promise<boolean> {
    this.watching = true;
    try {
      this.status.set(await this.sockets.ask('ranked:watch'));
      return true;
    } catch {
      return false;
    }
  }

  unwatch(): void {
    this.watching = false;
    this.socket.emit('ranked:unwatch');
  }

  async join(): Promise<void> {
    askForSystemNotifications();
    try {
      const result = await whilePending(flag(this.joining), async () => {
        await this.loader.load();
        return this.sockets.ask('ranked:join', { handling: this.settings.settings().handling });
      });
      if (!result.ok) {
        this.toasts.error({ title: JOIN_FAILED, text: result.error });
        return;
      }
      this.result.set(null);
    } catch {
      this.toasts.error({
        title: JOIN_FAILED,
        text: this.loader.loaded() ? NO_ANSWER : GAME_NOT_LOADED,
      });
    }
  }

  leave(): void {
    this.socket.emit('ranked:leave');
    this.queuedAt.set(null);
  }

  private ofThisPlayer<T>(): WritableSignal<T | null> {
    return linkedSignal<string | null, T | null>({
      source: this.auth.playerId,
      computation: () => null,
    });
  }
}
