import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { MOD_IDS, type ModId, type SoloOptions } from '@blubbio/game';
import { defaultVariant } from '@blubbio/shared';
import { spinner } from 'styled-system/recipes';
import type { LeaderboardExtra } from '../../features/leaderboard-table/leaderboard-table';
import { SoloScreen } from '../../features/solo-screen/solo-screen';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { ModPicker } from './features/mod-picker/mod-picker';

@Component({
  selector: 'app-highscore-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen, ModPicker],
  template: `
    <app-solo-screen
      mode="highscore"
      [variant]="variant"
      title="Highscore"
      about="Every bubble you clear brings the next level closer: faster, messier, more points."
      [options]="options()"
      [extras]="extras()"
    >
      @if (modSettings.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading the mods"></span>
      } @else if (offersMods()) {
        @if (modSettings.value(); as played) {
          <app-mod-picker [settings]="played.settings" [(selected)]="mods" />
        }
      }
    </app-solo-screen>
  `,
})
export class HighscorePage {
  private readonly gameSettings = inject(GameSettingsApiService);

  protected readonly variant = defaultVariant('highscore');
  // Kept from run to run
  protected readonly mods = signal<ModId[]>([]);
  // The mods the settings offer, with their multipliers
  protected readonly modSettings = resource({
    loader: () => this.gameSettings.current('highscore', this.variant),
  });
  protected readonly offersMods = computed(() => {
    const offered = this.modSettings.value()?.settings.mods;
    return offered !== undefined && MOD_IDS.some((id) => offered[id] !== null);
  });
  protected readonly options = computed(
    (): SoloOptions => ({ mods: this.offersMods() ? this.mods() : [], headStart: 0 }),
  );
  protected readonly extras = computed((): LeaderboardExtra[] =>
    this.offersMods() ? ['mods'] : [],
  );
  protected readonly loading = spinner();

  constructor() {
    toastLoadErrors(this.modSettings, 'The mods');
  }
}
