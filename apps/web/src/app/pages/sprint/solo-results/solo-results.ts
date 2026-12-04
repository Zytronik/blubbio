import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { isRegistered, replayFile } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { FormButton } from '../../../components/form-button/form-button';
import { AuthStore } from '../../../core/auth/auth.store';
import { formatGameTime } from '../../../core/game/format-time';
import { statRows } from '../../../core/game/stat-rows';
import { downloadReplay } from '../../../core/replays/replay-bytes';
import type { GameResult } from '../game-view/game-view';

@Component({
  selector: 'app-solo-results',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    <main [class]="styles.main">
      <h1 [class]="styles.title">{{ headline() }}</h1>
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
  protected readonly headline = computed(() =>
    this.won() ? formatGameTime(this.result().summary.duration) : 'Topped out',
  );

  protected readonly stats = computed(() =>
    statRows(this.result().summary.stats, { versus: false }),
  );
  // When the results showed: the game ended just before
  private readonly playedAt = new Date().toISOString();

  protected readonly styles = {
    main: css({ display: 'flex', flexDir: 'column', gap: 'section', minH: 'screen', p: 'section' }),
    title: css({
      textStyle: 'heading.hero',
      color: 'mode.sprint',
      fontVariantNumeric: 'tabular-nums',
    }),
    note: css({ textStyle: 'body.default' }),
    stats: css({ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 'field' }),
    label: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    value: css({ textStyle: 'body.label', fontVariantNumeric: 'tabular-nums' }),
    actions: css({ display: 'flex', gap: 'stack' }),
  };

  protected download(): void {
    const { replay, summary } = this.result();
    const user = this.auth.user();
    const player = {
      username: user?.username ?? 'Player',
      registered: user !== null && isRegistered(user),
    };
    const board = { ...replay, duration: summary.duration };
    const round = { boards: [board], winner: summary.status === 'won' ? 0 : null };
    void downloadReplay(replayFile('sprint', this.playedAt, [player], [round]), 0);
  }
}
