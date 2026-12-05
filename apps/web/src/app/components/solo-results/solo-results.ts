import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { type SoloMode, isRegistered, replayFile, soloResult } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { formatResult } from '../../core/game/format-result';
import type { GameResult } from '../../core/game/game-result';
import { statRows } from '../../core/game/stat-rows';
import { downloadReplay } from '../../core/replays/replay-bytes';
import { FormButton } from '../form-button/form-button';

const TITLES: Readonly<Record<SoloMode, string>> = {
  sprint: css({
    textStyle: 'heading.hero',
    color: 'mode.sprint',
    fontVariantNumeric: 'tabular-nums',
  }),
  highscore: css({
    textStyle: 'heading.hero',
    color: 'mode.highscore',
    fontVariantNumeric: 'tabular-nums',
  }),
};

@Component({
  selector: 'app-solo-results',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <main [class]="styles.main">
      <h1 [class]="titles[result().mode]">{{ headline() }}</h1>
      @if (note(); as text) {
        <p [class]="styles.note">{{ text }}</p>
      }
      <dl [class]="styles.stats">
        @for (stat of stats(); track stat.label) {
          <dt [class]="styles.label">{{ stat.label }}</dt>
          <dd [class]="styles.value">{{ stat.value }}</dd>
        }
      </dl>
      <div [class]="styles.actions">
        <button type="button" appButton (click)="again.emit()">Again</button>
        <button type="button" appButton tone="secondary" (click)="closed.emit()">Done</button>
        <button type="button" appButton [tone]="won() ? 'ghost' : 'secondary'" (click)="download()">
          Download replay
        </button>
      </div>
    </main>
  `,
})
export class SoloResults {
  readonly result = input.required<GameResult>();
  readonly note = input<string | null>(null);
  readonly again = output();
  readonly closed = output();

  private readonly auth = inject(AuthStore);

  protected readonly won = computed(() => this.result().summary.status === 'won');
  // A sprint's time or a run's points
  protected readonly headline = computed(() => {
    const { mode, summary } = this.result();
    return this.won() ? formatResult(mode, soloResult(mode, summary)) : 'Topped out';
  });

  protected readonly stats = computed(() =>
    statRows(this.result().summary.stats, this.result().mode),
  );
  // When the results showed: the game ended just before
  private readonly playedAt = new Date().toISOString();

  protected readonly titles = TITLES;
  protected readonly styles = {
    main: css({ display: 'flex', flexDir: 'column', gap: 'section', minH: 'screen', p: 'section' }),
    note: css({ textStyle: 'body.default' }),
    stats: css({ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 'field' }),
    label: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    value: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
    actions: css({ display: 'flex', gap: 'stack' }),
  };

  protected download(): void {
    const { mode, replay, summary } = this.result();
    const user = this.auth.user();
    const player = {
      username: user?.username ?? 'Player',
      registered: user !== null && isRegistered(user),
    };
    const board = { ...replay, duration: summary.duration };
    const round = { boards: [board], winner: summary.status === 'won' ? 0 : null };
    void downloadReplay(replayFile(mode, this.playedAt, [player], [round]));
  }
}
