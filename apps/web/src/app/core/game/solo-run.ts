import { Injectable, inject, signal } from '@angular/core';
import type { ModId } from '@blubbio/game';
import {
  type ModeSettings,
  type SoloBest,
  type SoloMode,
  type Variant,
  isBetterResult,
  soloResult,
} from '@blubbio/shared';
import type { GameResult } from './game-result';
import { errorMessage } from '../api/error-message';
import { AuthStore } from '../auth/auth.store';
import { ToastStore } from '../toasts/toast.store';
import { formatPoints, formatResult } from './format-result';
import { formatGameTime } from './format-time';
import { GameSettingsApiService } from './game-settings-api.service';
import { GamesApiService } from './games-api.service';
import { saveGuestBest } from './guest-bests';

const NOT_SAVED = "This run isn't saved. Download the replay to keep it.";
const REGISTER = 'Register to get on the leaderboards.';

export type SoloPhase =
  | { name: 'lobby' }
  | { name: 'playing'; settings: ModeSettings; mods: ModId[] }
  | { name: 'results'; result: GameResult };

const FIRST: Readonly<Record<SoloMode, string>> = {
  sprint: 'Your first sprint!',
  highscore: 'Your first run!',
};

// How much better than the best before: a sprint is faster, a highscore has more points.
function gain(mode: SoloMode, result: number, previous: number): string {
  return mode === 'sprint'
    ? `${formatGameTime(previous - result)} faster`
    : `${formatPoints(result - previous)} more points`;
}

function bestNote(mode: SoloMode, { result, previousBest, rank }: SoloBest): string {
  if (previousBest === null) return `${FIRST[mode]} You're #${rank}.`;
  if (isBetterResult(mode, result, previousBest)) {
    return `New personal best, ${gain(mode, result, previousBest)}! You're #${rank}.`;
  }
  return `Your best is ${formatResult(mode, previousBest)}, #${rank} on the leaderboard.`;
}

function guestNote(mode: SoloMode, result: number, previousBest: number | null): string {
  if (previousBest === null) return `${FIRST[mode]} ${REGISTER}`;
  if (isBetterResult(mode, result, previousBest)) {
    return `New personal best, ${gain(mode, result, previousBest)}! ${REGISTER}`;
  }
  return `Your best is ${formatResult(mode, previousBest)}. ${REGISTER}`;
}

// A solo mode's page: the lobby, a run, its results. Finished runs are sent in for users and
// kept in this browser for guests. Provided by each page.
@Injectable()
export class SoloRun {
  private readonly auth = inject(AuthStore);
  private readonly api = inject(GamesApiService);
  private readonly toasts = inject(ToastStore);
  private readonly gameSettings = inject(GameSettingsApiService);

  readonly phase = signal<SoloPhase>({ name: 'lobby' });
  readonly note = signal<string | null>(null);
  readonly starting = signal(false);

  // Each game asks for the current settings: an admin may have changed them since the last.
  async play(mode: SoloMode, variant: Variant, mods: ModId[] = []): Promise<void> {
    this.starting.set(true);
    try {
      const settings = await this.gameSettings.current(mode, variant);
      this.phase.set({ name: 'playing', settings, mods });
    } catch (error: unknown) {
      this.toasts.error(`The game couldn't start. ${errorMessage(error)}`);
      this.phase.set({ name: 'lobby' });
    } finally {
      this.starting.set(false);
    }
  }

  toLobby(): void {
    this.phase.set({ name: 'lobby' });
  }

  async finish(result: GameResult): Promise<void> {
    this.phase.set({ name: 'results', result });
    const { mode, summary, settingsId, mods } = result;
    if (summary.status !== 'won') {
      this.note.set(NOT_SAVED);
      return;
    }
    this.note.set(null);
    const value = soloResult(mode, summary);
    if (this.auth.isGuest()) {
      const achievedAt = new Date().toISOString();
      const { shotsPerSecond } = summary.stats;
      const previousBest = saveGuestBest(mode, {
        settingsId,
        result: value,
        shotsPerSecond,
        mods,
        achievedAt,
      });
      this.note.set(guestNote(mode, value, previousBest));
      return;
    }
    const { rulesVersion, seed, handling, inputs } = result.replay;
    try {
      const record = await this.api.submit({
        mode,
        settingsId,
        mods,
        rulesVersion,
        seed,
        handling,
        inputs,
      });
      const shown = this.phase();
      if (record.best && shown.name === 'results' && shown.result === result) {
        this.note.set(bestNote(mode, record.best));
      }
    } catch (error: unknown) {
      this.toasts.error(`Your game couldn't be saved. ${errorMessage(error)}`);
    }
  }
}
