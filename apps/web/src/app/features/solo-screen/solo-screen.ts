import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  contentChild,
  inject,
  input,
} from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { PlayDevice } from '../../core/game/play-device';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { SoloRun } from '../../core/game/solo-run';
import { FormButton } from '../../ui/form-button/form-button';
import { PlayBlocked } from '../../ui/play-blocked/play-blocked';
import { Screen } from '../../ui/screen/screen';
import { GameView } from '../game-view/game-view';
import { SoloLeaderboard } from '../solo-leaderboard/solo-leaderboard';
import { SoloResults } from '../solo-results/solo-results';

@Component({
  selector: 'app-solo-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NgTemplateOutlet,
    Screen,
    FormButton,
    GameView,
    PlayBlocked,
    SoloResults,
    SoloLeaderboard,
  ],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        @if (lobby(); as own) {
          <ng-container [ngTemplateOutlet]="own" />
        } @else {
          <app-screen [title]="names[mode()]" [mode]="mode()" back="/solo">
            <div [class]="styles.panel">
              @if (about(); as about) {
                <p [class]="styles.about">{{ about }}</p>
              }
              @if (device.blocker(); as blocker) {
                <app-play-blocked [blocker]="blocker" />
              } @else {
                <div>
                  <button type="button" appButton [pending]="run.starting()" (click)="play()">
                    Play
                  </button>
                </div>
              }
            </div>
            <app-solo-leaderboard [mode]="mode()" />
          </app-screen>
        }
      }
      @case ('playing') {
        @if (current.name === 'playing') {
          <app-game-view
            [mode]="mode()"
            [settings]="current.settings"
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
export class SoloScreen {
  readonly mode = input.required<SoloMode>();
  readonly about = input<string>();

  protected readonly names = GAME_MODE_NAMES;
  protected readonly lobby = contentChild(TemplateRef);

  protected readonly run = inject(SoloRun);
  protected readonly device = inject(PlayDevice);
  protected readonly styles = {
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };

  protected play(): void {
    void this.run.play(this.mode());
  }
}
