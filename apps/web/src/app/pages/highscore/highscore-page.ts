import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import type { ModId } from '@blubbio/game';
import { MODE_VARIANTS } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../components/form-button/form-button';
import { GameView } from '../../components/game-view/game-view';
import { Screen } from '../../components/screen/screen';
import type { LeaderboardExtra } from '../../components/leaderboard-table/leaderboard-table';
import { SoloLeaderboard } from '../../components/solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../../components/solo-results/solo-results';
import { type Tab, Tabs } from '../../components/tabs/tabs';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { VARIANT_NAMES } from '../../core/game/mode-names';
import { SoloRun } from '../../core/game/solo-run';
import { ModPicker } from './mod-picker/mod-picker';

type HighscoreVariant = (typeof MODE_VARIANTS.highscore)[number];

// How each prototype plays with the settings it started with
const ABOUT: Readonly<Record<HighscoreVariant, string>> = {
  steady: 'Two minutes on the same board: every point counts the same.',
  rising: 'Every bubble you clear brings the next level closer: faster, messier, more points.',
  timed: 'Every 30 seconds the rows get messier and points are worth more.',
  fading: 'Timed, and the aim line and the landing bubble fade away as you go.',
  mods: 'Turn on mods: each one makes it harder and multiplies your points.',
};

const TABS: Tab[] = MODE_VARIANTS.highscore.map((id) => ({ id, label: VARIANT_NAMES[id] }));

@Component({
  selector: 'app-highscore-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, FormButton, ModPicker, GameView, SoloResults, SoloLeaderboard],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen title="Highscore" mode="highscore" back="/solo">
          <app-tabs label="Variant" [tabs]="tabs" [(selected)]="variant" />
          <div role="tabpanel" [attr.aria-labelledby]="'tab-' + variant()" [class]="styles.panel">
            <p [class]="styles.about">{{ about() }}</p>
            @if (variant() === 'mods') {
              @if (modSettings.value(); as played) {
                <app-mod-picker [settings]="played.settings" [(selected)]="mods" />
              } @else if (modSettings.isLoading()) {
                <span [class]="loading" role="status" aria-label="Loading the mods"></span>
              }
            }
            <div>
              <button type="button" appButton [pending]="run.starting()" (click)="play()">
                Play
              </button>
            </div>
          </div>
          <app-solo-leaderboard mode="highscore" [variant]="variant()" [extras]="extras()" />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            mode="highscore"
            [settings]="current.settings"
            [options]="current.options"
            (finished)="run.finish($event)"
            (left)="run.toLobby()"
          />
        }
      }
      @case ('results') {
        @if (current.name === 'results') {
          <app-solo-results
            [result]="current.result"
            [note]="run.note()"
            (again)="play()"
            (closed)="run.toLobby()"
          />
        }
      }
    }
  `,
})
export class HighscorePage {
  private readonly gameSettings = inject(GameSettingsApiService);
  protected readonly run = inject(SoloRun);

  protected readonly tabs = TABS;
  protected readonly variant = signal<HighscoreVariant>('steady');
  protected readonly about = computed(() => ABOUT[this.variant()]);
  protected readonly extras = computed((): LeaderboardExtra[] =>
    this.variant() === 'mods' ? ['mods'] : [],
  );
  // Kept from run to run
  protected readonly mods = signal<ModId[]>([]);
  // The mods the variant offers, with their multipliers
  protected readonly modSettings = resource({
    params: () => (this.variant() === 'mods' ? 'mods' : undefined),
    loader: ({ params }) => this.gameSettings.current('highscore', params),
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    toastLoadErrors(this.modSettings, 'The mods');
  }

  protected play(): void {
    const variant = this.variant();
    const mods = variant === 'mods' ? this.mods() : [];
    void this.run.play('highscore', variant, { mods, headStart: 0 });
  }
}
