import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FEATURE_STATUSES, type FeatureRequest, type FeatureStatus } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, listItem } from 'styled-system/recipes';
import { PlayerName } from '../../../../features/player-name/player-name';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { timeAgo } from '../../../../core/dates/time-ago';
import { FormButton } from '../../../../ui/form-button/form-button';
import { VoteButton } from '../../ui/vote-button/vote-button';
import { FEATURE_STATUS_NAMES } from '../../../../core/roadmap/feature-status-names';

@Component({
  selector: 'app-request-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerName, VoteButton, MenuSound, FormButton],
  host: { '[class]': 'row' },
  template: `
    @let shown = request();
    <app-vote-button
      [votes]="shown.votes"
      [voted]="shown.voted"
      [title]="shown.title"
      [disabled]="!canVote()"
      [pending]="pending()"
      (toggled)="voted.emit($event)"
    />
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
      <select
        appMenuSound
        #status
        aria-label="Status"
        [class]="select"
        [disabled]="pending()"
        (change)="statusChanged.emit(statusOf(status.value))"
      >
        @for (option of statuses; track option) {
          <option [value]="option" [selected]="option === shown.status">
            {{ names[option] }}
          </option>
        }
      </select>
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
  protected readonly select = inputRecipe({ width: 'auto' });
  protected readonly styles = {
    text: css({ display: 'flex', flexDir: 'column', gap: '2', flex: '1', minW: '0' }),
    title: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    description: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    meta: css({ display: 'flex', gap: '4', textStyle: 'body.small', layerStyle: 'muted' }),
    status: css({
      textStyle: 'body.label',
      px: '8',
      py: '2',
      rounded: 'full',
      borderWidth: 'thin',
      borderStyle: 'solid',
      borderColor: 'border.strong',
      layerStyle: 'muted',
    }),
  };

  protected statusOf(value: string): FeatureStatus {
    return FEATURE_STATUSES.find((status) => status === value) ?? this.request().status;
  }
}
