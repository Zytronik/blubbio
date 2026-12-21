import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { SOLO_FINISH, isRegistered, replayFile, soloResult } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { SettingsStore } from '../../core/settings/settings.store';
import { formatResult } from '../../core/game/format-result';
import { formatClock } from '../../core/game/format-time';
import type { GameResult } from '../../core/game/game-result';
import { MODE_TEXT_COLORS } from '../../core/game/mode-colors';
import { statRows } from '../../core/game/stat-rows';
import { replayDownload } from '../../core/replays/replay-download';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-solo-results',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '(window:keydown)': 'onKey($event)' },
  template: `
    <main [class]="styles.main">
      <div [class]="styles.heading">
        <h1 [class]="titleClass()">{{ headline() }}</h1>
        @if (headStart(); as start) {
          <p [class]="styles.from">From {{ start }}</p>
        }
      </div>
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
        <button
          type="button"
          appButton
          [tone]="finished() ? 'ghost' : 'secondary'"
          (click)="download()"
        >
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
  private readonly downloadFile = replayDownload();
  private readonly settings = inject(SettingsStore);

  protected onKey(event: KeyboardEvent): void {
    const combined = event.ctrlKey || event.metaKey || event.altKey;
    if (event.defaultPrevented || event.repeat || combined) return;
    if (!this.settings.settings().controls.restart.includes(event.code)) return;
    event.preventDefault();
    this.again.emit();
  }

  protected readonly finished = computed(
    () => this.result().summary.status === SOLO_FINISH[this.result().mode],
  );
  protected readonly headline = computed(() => {
    const { mode, summary, options } = this.result();
    return this.finished() ? formatResult(mode, soloResult(mode, summary, options)) : 'Topped out';
  });
  protected readonly headStart = computed(() => {
    const { headStart } = this.result().options;
    return headStart > 0 ? formatClock(headStart) : null;
  });
  protected readonly titleClass = computed(() =>
    cx(this.styles.title, MODE_TEXT_COLORS[this.result().mode]),
  );

  protected readonly stats = computed(() =>
    statRows(this.result().summary.stats, this.result().mode),
  );
  private readonly playedAt = new Date().toISOString();

  protected readonly styles = {
    main: css({ display: 'flex', flexDir: 'column', gap: 'section', minH: 'screen', p: 'section' }),
    heading: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    title: css({ textStyle: 'heading.hero', fontVariantNumeric: 'tabular-nums' }),
    from: css({ textStyle: 'body.label', layerStyle: 'muted', fontVariantNumeric: 'tabular-nums' }),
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
    this.downloadFile(replayFile(mode, this.playedAt, [player], [round]));
  }
}
