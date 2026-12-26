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
import { loaded } from '../../../../core/api/loaded';
import { AuthStore } from '../../../../core/auth/auth.store';
import { formatResult } from '../../../../core/game/format-result';
import { type SoloRecords, SoloRecordsService } from '../../../../core/game/solo-records';
import { StatBox } from '../../../../ui/stat-box/stat-box';
import { TryAgain } from '../../../../ui/try-again/try-again';

@Component({
  selector: 'app-mode-records',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatBox, TryAgain],
  host: { '[class]': 'styles.root', '[attr.aria-busy]': 'current().isLoading() || null' },
  template: `
    @if (current().error()) {
      <p role="alert" [class]="styles.failed">
        The records didn't load ·
        <app-try-again [pending]="current().isLoading()" (retry)="current().reload()" />
      </p>
    } @else {
      <app-stat-box label="World #1" tone="filled" [stat]="world()" />
      <app-stat-box label="Your best" [stat]="yours()" />
      @if (records() === undefined) {
        <span [class]="styles.loading" role="status" aria-label="Loading the records"></span>
      }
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
  protected readonly world = computed(() => {
    const records = this.records();
    if (records === undefined) return null;
    const { world } = records;
    return { value: this.shown(world?.result), note: world?.username ?? 'Be the first!' };
  });
  protected readonly yours = computed(() => {
    const records = this.records();
    if (records === undefined) return null;
    const recent = this.auth.isGuest() ? 'In this browser' : 'This season';
    return {
      value: this.shown(records.yours?.result),
      note: records.yours === null ? 'No games yet' : recent,
    };
  });

  protected readonly styles = {
    root: css({ display: 'flex', gap: '12', w: 'full', minH: 'records' }),
    loading: css({ srOnly: true }),
    failed: css({ alignSelf: 'center', textStyle: 'galaxy.label' }),
  };

  private shown(result: number | undefined): string {
    return result === undefined ? '–' : formatResult(this.mode(), result);
  }

  private recordsOf(mode: SoloMode): ResourceRef<SoloRecords | undefined> {
    return resource({
      params: () => this.auth.user()?.username,
      loader: ({ params: username }) => this.api.load(mode, username),
    });
  }
}
