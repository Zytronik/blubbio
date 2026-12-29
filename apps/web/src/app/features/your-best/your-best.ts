import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { loaded } from '../../core/api/loaded';
import { AuthStore } from '../../core/auth/auth.store';
import { formatResult } from '../../core/game/format-result';
import { PlaceColor } from '../../core/game/place-color';
import { SoloRecordsService } from '../../core/game/solo-records';
import { TryAgain } from '../../ui/try-again/try-again';

@Component({
  selector: 'app-your-best',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlaceColor, TryAgain],
  host: {
    role: 'region',
    '[class]': 'styles.root',
    '[attr.aria-label]': 'label()',
    '[attr.aria-busy]': 'records.isLoading() || null',
  },
  template: `
    <span [class]="styles.label">{{ label() }}</span>
    @if (records.error()) {
      <p role="alert" [class]="styles.note">
        It didn't load ·
        <app-try-again [pending]="records.isLoading()" (retry)="records.reload()" />
      </p>
    } @else if (shown()) {
      <span [class]="styles.result">{{ result() }}</span>
      <span [class]="styles.note" [appPlace]="place()" [onPlanet]="true">{{ note() }}</span>
    } @else {
      <span
        [class]="styles.hidden"
        role="status"
        [attr.aria-label]="'Loading ' + label().toLowerCase()"
      ></span>
    }
  `,
})
export class YourBest {
  readonly mode = input.required<SoloMode>();
  readonly label = input.required<string>();

  private readonly auth = inject(AuthStore);
  private readonly api = inject(SoloRecordsService);

  private readonly username = computed(() => this.auth.user()?.username);
  protected readonly records = resource({
    params: () => {
      const username = this.username();
      return username === undefined ? undefined : { mode: this.mode(), username };
    },
    loader: ({ params: { mode, username } }) => this.api.load(mode, username),
  });
  protected readonly shown = computed(() => loaded(this.records));
  protected readonly result = computed(() => {
    const yours = this.shown()?.yours;
    return yours ? formatResult(this.mode(), yours.result) : '–';
  });
  protected readonly place = computed(() => this.shown()?.yours?.rank ?? null);
  protected readonly note = computed(() => {
    const yours = this.shown()?.yours;
    if (!yours) return 'No runs yet';
    return yours.rank === null ? 'In this browser' : `#${yours.rank} global`;
  });

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexDir: 'column',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      minH: 'yourBest',
      stagePt: 14,
      stagePb: 14,
      stagePs: { base: 16, _wide: 22 },
      stagePe: { base: 16, _wide: 22 },
      rounded: 'mode',
      layerStyle: 'planetPop',
      '--pop': '{colors.sky.star}',
    }),
    label: css({ textStyle: 'galaxy.overline' }),
    result: css({ textStyle: 'galaxy.card', fontVariantNumeric: 'tabular-nums' }),
    note: css({ textStyle: 'galaxy.label' }),
    hidden: css({ srOnly: true }),
  };
}
