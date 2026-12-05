import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  resource,
  signal,
} from '@angular/core';
import { MODE_VARIANTS } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../components/form-button/form-button';
import { GameView } from '../../components/game-view/game-view';
import type { LeaderboardExtra } from '../../components/leaderboard-table/leaderboard-table';
import { Screen } from '../../components/screen/screen';
import { SoloLeaderboard } from '../../components/solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../../components/solo-results/solo-results';
import { type Tab, Tabs } from '../../components/tabs/tabs';
import { toastLoadErrors } from '../../core/api/toast-load-errors';
import { GameSettingsApiService } from '../../core/game/game-settings-api.service';
import { VARIANT_NAMES } from '../../core/game/mode-names';
import { SoloRun } from '../../core/game/solo-run';
import { StartPicker } from './start-picker/start-picker';

type SurvivalVariant = (typeof MODE_VARIANTS.survival)[number];

const ABOUT: Readonly<Record<SurvivalVariant, string>> = {
  classic: 'Rows push in faster and messier as time goes on. Stay alive as long as you can.',
  headStart: 'Skip ahead to where it gets hard: you rank by the time you reach.',
};

const TABS: Tab[] = MODE_VARIANTS.survival.map((id) => ({ id, label: VARIANT_NAMES[id] }));

@Component({
  selector: 'app-survival-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, FormButton, StartPicker, GameView, SoloResults, SoloLeaderboard],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <app-screen title="Survival" mode="survival" back="/solo">
          <app-tabs label="Variant" [tabs]="tabs" [(selected)]="variant" />
          <div role="tabpanel" [attr.aria-labelledby]="'tab-' + variant()" [class]="styles.panel">
            <p [class]="styles.about">{{ about() }}</p>
            @if (variant() === 'headStart') {
              @if (startSettings.value(); as played) {
                <app-start-picker [settings]="played.settings" [(selected)]="headStart" />
              } @else if (startSettings.isLoading()) {
                <span [class]="loading" role="status" aria-label="Loading the head starts"></span>
              }
            }
            <div>
              <button type="button" appButton [pending]="run.starting()" (click)="play()">
                Play
              </button>
            </div>
          </div>
          <app-solo-leaderboard mode="survival" [variant]="variant()" [extras]="extras()" />
        </app-screen>
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            mode="survival"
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
export class SurvivalPage {
  private readonly gameSettings = inject(GameSettingsApiService);
  protected readonly run = inject(SoloRun);

  protected readonly tabs = TABS;
  protected readonly variant = signal<SurvivalVariant>('classic');
  protected readonly about = computed(() => ABOUT[this.variant()]);
  protected readonly extras = computed((): LeaderboardExtra[] =>
    this.variant() === 'headStart' ? ['headStart'] : [],
  );
  // ms into the levels; kept from run to run
  protected readonly headStart = signal(0);
  // The head starts the variant offers, with the levels they start at
  protected readonly startSettings = resource({
    params: () => (this.variant() === 'headStart' ? 'headStart' : undefined),
    loader: ({ params }) => this.gameSettings.current('survival', params),
  });
  protected readonly loading = spinner();
  protected readonly styles = {
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  constructor() {
    toastLoadErrors(this.startSettings, 'The head starts');
  }

  protected play(): void {
    const variant = this.variant();
    const headStart = variant === 'headStart' ? this.headStart() : 0;
    void this.run.play('survival', variant, { mods: [], headStart });
  }
}
