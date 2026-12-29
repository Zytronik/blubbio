import { Injectable, inject, signal } from '@angular/core';
import { hasEdits } from '@blubbio/game';
import {
  SOLO_FINISH,
  type ModeSettings,
  type SoloBest,
  type SoloMode,
  isBetterResult,
  soloResult,
  countCleared,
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
import { flag } from '../pending/pending';

const NOT_SAVED = "This run isn't saved. Download the replay to keep it.";
const EDITED = 'An admin changed this run, so it counts for no leaderboard.';
const REGISTER = 'Register to get on the leaderboards.';

type SoloPhase =
  | { name: 'lobby' }
  | { name: 'playing'; settings: ModeSettings }
  | { name: 'results'; result: GameResult };

const FIRST: Readonly<Record<SoloMode, string>> = {
  sprint: 'Your first sprint!',
  highscore: 'Your first run!',
  survival: 'Your first survival!',
};

export interface RunNote {
  text: string;
  place: number | null;
}

const unplaced = (text: string): RunNote => ({ text, place: null });

function gain(mode: SoloMode, result: number, previous: number): string {
  switch (mode) {
    case 'sprint':
      return `${formatGameTime(previous - result)} faster`;
    case 'highscore':
      return `${formatPoints(result - previous)} more points`;
    case 'survival':
      return `${formatGameTime(result - previous)} longer`;
  }
}

function bestNote(mode: SoloMode, { result, previousBest, rank }: SoloBest): RunNote {
  if (previousBest === null) return { text: FIRST[mode], place: rank };
  if (isBetterResult(mode, result, previousBest)) {
    return { text: `New personal best, ${gain(mode, result, previousBest)}!`, place: rank };
  }
  return { text: `Your best is ${formatResult(mode, previousBest)}.`, place: rank };
}

function guestNote(mode: SoloMode, result: number, previousBest: number | null): string {
  if (previousBest === null) return `${FIRST[mode]} ${REGISTER}`;
  if (isBetterResult(mode, result, previousBest)) {
    return `New personal best, ${gain(mode, result, previousBest)}! ${REGISTER}`;
  }
  return `Your best is ${formatResult(mode, previousBest)}. ${REGISTER}`;
}

@Injectable()
export class SoloRun {
  private readonly auth = inject(AuthStore);
  private readonly api = inject(GamesApiService);
  private readonly toasts = inject(ToastStore);
  private readonly gameSettings = inject(GameSettingsApiService);

  readonly phase = signal<SoloPhase>({ name: 'lobby' });
  readonly note = signal<RunNote | null>(null);
  readonly starting = signal(false);

  async play(mode: SoloMode): Promise<void> {
    const started = await this.toasts.attempt(
      flag(this.starting),
      async () => {
        const settings = await this.gameSettings.current(mode);
        this.phase.set({ name: 'playing', settings });
      },
      "The game couldn't start",
    );
    if (!started) this.phase.set({ name: 'lobby' });
  }

  toLobby(): void {
    this.phase.set({ name: 'lobby' });
  }

  async finish(result: GameResult): Promise<void> {
    this.phase.set({ name: 'results', result });
    const { mode, summary, settingsId, seasonId, options } = result;
    if (summary.status !== SOLO_FINISH[mode]) {
      this.note.set(unplaced(NOT_SAVED));
      return;
    }
    const edited = hasEdits(result.replay.inputs);
    this.note.set(edited ? unplaced(EDITED) : null);
    const value = soloResult(mode, summary, options);
    if (this.auth.isGuest()) {
      if (edited) return;
      const achievedAt = new Date().toISOString();
      const { shotsPerSecond, maxCombo } = summary.stats;
      const previousBest = saveGuestBest(mode, {
        seasonId,
        result: value,
        shotsPerSecond,
        maxCombo,
        bubblesCleared: countCleared(summary.stats),
        ...options,
        achievedAt,
      });
      this.note.set(unplaced(guestNote(mode, value, previousBest)));
      return;
    }
    const { rulesVersion, seed, handling, inputs } = result.replay;
    try {
      const record = await this.api.submit({
        mode,
        settingsId,
        ...options,
        rulesVersion,
        seed,
        handling,
        inputs,
        duration: summary.duration,
      });
      const shown = this.phase();
      if (record.best && shown.name === 'results' && shown.result === result) {
        this.note.set(bestNote(mode, record.best));
      }
    } catch (error: unknown) {
      this.toasts.error({ title: "Your game couldn't be saved", text: errorMessage(error) });
    }
  }
}
