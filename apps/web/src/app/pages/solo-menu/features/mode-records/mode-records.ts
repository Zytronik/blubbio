import {
  ChangeDetectionStrategy,
  Component,
  type ResourceRef,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { loaded } from '../../../../core/api/loaded';
import { AuthStore } from '../../../../core/auth/auth.store';
import { formatResult } from '../../../../core/game/format-result';
import { type SoloRecords, SoloRecordsService } from '../../../../core/game/solo-records';
import { TryAgain } from '../../../../ui/try-again/try-again';

const box = css.raw({
  display: 'flex',
  flexDir: 'column',
  justifyContent: 'space-between',
  flex: '1',
  minW: '0',
  stagePt: { base: 12, _wide: 10 },
  stagePb: { base: 12, _wide: 10 },
  px: { base: '12', _wide: '16' },
  rounded: 'toast',
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'fg.default',
});

@Component({
  selector: 'app-mode-records',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TryAgain],
  host: { '[class]': 'styles.root', '[attr.aria-busy]': 'current().isLoading() || null' },
  template: `
    @if (current().error()) {
      <p role="alert" [class]="styles.failed">
        The records didn't load ·
        <app-try-again [pending]="current().isLoading()" (retry)="current().reload()" />
      </p>
    } @else {
      <div [class]="styles.world">
        <span [class]="styles.label">World #1</span>
        @if (records(); as records) {
          <span [class]="styles.result">{{ shown(records.world?.result) }}</span>
          <span [class]="styles.name">{{ records.world?.username ?? 'Be the first!' }}</span>
        } @else {
          <span [class]="spinnerStyles" role="status" aria-label="Loading the records"></span>
        }
      </div>
      <div [class]="styles.yours">
        <span [class]="styles.label">Your best</span>
        @if (records(); as records) {
          <span [class]="styles.result">{{ shown(records.yours?.result) }}</span>
          <span [class]="styles.name">{{ note() }}</span>
        } @else {
          <span [class]="spinnerStyles" aria-hidden="true"></span>
        }
      </div>
    }
  `,
})
export class ModeRecords {
  readonly mode = input.required<SoloMode>();

  private readonly auth = inject(AuthStore);
  private readonly api = inject(SoloRecordsService);

  private readonly all: Readonly<Record<SoloMode, ResourceRef<SoloRecords | undefined>>> = {
    sprint: this.recordsOf('sprint'),
    highscore: this.recordsOf('highscore'),
    survival: this.recordsOf('survival'),
  };
  protected readonly current = computed(() => this.all[this.mode()]);
  protected readonly records = computed(() => loaded(this.current()));
  protected readonly note = computed(() => {
    if (this.records()?.yours === null) return 'No games yet';
    return this.auth.isGuest() ? 'In this browser' : 'This season';
  });

  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    root: css({ display: 'flex', gap: '12', w: 'full', minH: 'records' }),
    world: css(box, { bg: 'fg.default', color: 'bg.canvas' }),
    yours: css(box),
    label: css({ textStyle: 'galaxy.overline', whiteSpace: 'nowrap' }),
    result: css({ textStyle: 'galaxy.action' }),
    name: css({ textStyle: 'galaxy.label', truncate: true }),
    failed: css({ alignSelf: 'center', textStyle: 'galaxy.label' }),
  };

  protected shown(result: number | undefined): string {
    return result === undefined ? '–' : formatResult(this.mode(), result);
  }

  private recordsOf(mode: SoloMode): ResourceRef<SoloRecords | undefined> {
    return resource({
      params: () => this.auth.user()?.username,
      loader: ({ params: username }) => this.api.load(mode, username),
    });
  }
}
