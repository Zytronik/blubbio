import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import type { SoloOptions } from '@blubbio/game';
import { defaultVariant } from '@blubbio/shared';
import { spinner } from 'styled-system/recipes';
import type { LeaderboardExtra } from '../../features/leaderboard-table/leaderboard-table';
import { SoloScreen } from '../../features/solo-screen/solo-screen';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { StartPicker } from './features/start-picker/start-picker';

@Component({
  selector: 'app-survival-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen, StartPicker],
  template: `
    <app-solo-screen
      mode="survival"
      [variant]="variant"
      title="Survival"
      about="Rows push in faster and messier as time goes on. Stay alive as long as you can."
      [options]="options()"
      [extras]="extras()"
    >
      @if (startSettings.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading the head starts"></span>
      } @else if (offersHeadStarts()) {
        @if (startSettings.value(); as played) {
          <app-start-picker [settings]="played.settings" [(selected)]="headStart" />
        }
      }
    </app-solo-screen>
  `,
})
export class SurvivalPage {
  private readonly gameSettings = inject(GameSettingsApiService);

  protected readonly variant = defaultVariant('survival');
  // ms into the levels; kept from run to run
  protected readonly headStart = signal(0);
  // The head starts the settings offer, with the levels they start at
  protected readonly startSettings = resource({
    loader: () => this.gameSettings.current('survival', this.variant),
  });
  protected readonly offersHeadStarts = computed(
    () => (this.startSettings.value()?.settings.headStarts.length ?? 0) > 0,
  );
  protected readonly options = computed(
    (): SoloOptions => ({ mods: [], headStart: this.offersHeadStarts() ? this.headStart() : 0 }),
  );
  protected readonly extras = computed((): LeaderboardExtra[] =>
    this.offersHeadStarts() ? ['headStart'] : [],
  );
  protected readonly loading = spinner();

  constructor() {
    toastLoadErrors(this.startSettings, 'The head starts');
  }
}
