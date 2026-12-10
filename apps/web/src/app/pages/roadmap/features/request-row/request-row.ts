import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FEATURE_STATUSES, type FeatureRequest, type FeatureStatus } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { listItem } from 'styled-system/recipes';
import { PlayerName } from '../../../../features/player-name/player-name';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { timeAgo } from '../../../../core/dates/time-ago';
import { FormButton } from '../../../../ui/form-button/form-button';
import { FEATURE_STATUS_NAMES } from '../../../../core/roadmap/feature-status-names';
import { FormsModule } from '@angular/forms';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';

@Component({
  selector: 'app-request-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerName, MenuSound, FormButton, FormsModule, FormField, FieldControl],
  host: { '[class]': 'row' },
  template: `
    @let shown = request();
    <button
      type="button"
      appButton
      size="sm"
      [tone]="shown.voted ? 'primary' : 'secondary'"
      [attr.aria-pressed]="shown.voted"
      [attr.aria-label]="(shown.voted ? 'Take back your vote for ' : 'Vote for ') + shown.title"
      [disabled]="!canVote()"
      [pending]="pending()"
      (click)="voted.emit(!shown.voted)"
    >
      ▲ {{ shown.votes }}
    </button>
    <div [class]="styles.text">
      <span [class]="styles.title">{{ shown.title }}</span>
      @if (shown.description) {
        <span [class]="styles.description">{{ shown.description }}</span>
      }
      <span [class]="styles.meta">
        <app-player-name [username]="shown.author" />
        · {{ ago() }}
      </span>
    </div>
    @if (managing()) {
      <app-form-field label="Status" [pending]="pending()">
        <select
          appFieldControl
          appMenuSound
          [ngModel]="shown.status"
          [disabled]="pending()"
          (ngModelChange)="statusChanged.emit($event)"
        >
          @for (option of statuses; track option) {
            <option [value]="option">{{ names[option] }}</option>
          }
        </select>
      </app-form-field>
      <button
        type="button"
        appButton
        tone="ghost"
        size="sm"
        [disabled]="pending()"
        (click)="removed.emit()"
      >
        Delete
      </button>
    } @else if (shown.status !== 'open') {
      <span [class]="styles.status">{{ names[shown.status] }}</span>
    }
  `,
})
export class RequestRow {
  readonly request = input.required<FeatureRequest>();
  readonly now = input.required<number>();
  readonly canVote = input(false);
  readonly managing = input(false);
  readonly pending = input(false);
  readonly voted = output<boolean>();
  readonly statusChanged = output<FeatureStatus>();
  readonly removed = output();

  protected readonly statuses = FEATURE_STATUSES;
  protected readonly names = FEATURE_STATUS_NAMES;
  protected readonly ago = computed(() => timeAgo(this.request().createdAt, this.now()));
  protected readonly row = listItem({ layout: 'row' });
  protected readonly styles = {
    text: css({ display: 'flex', flexDir: 'column', gap: '2', flex: '1', minW: '0' }),
    title: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    description: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    meta: css({ display: 'flex', gap: '4', textStyle: 'body.small', layerStyle: 'muted' }),
    status: css({ textStyle: 'body.label', layerStyle: 'muted' }),
  };
}
