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
import { SoloRun } from '../../core/game/solo-run';
import { GameView } from '../game-view/game-view';
import { SoloResults } from '../solo-results/solo-results';

@Component({
  selector: 'app-solo-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, GameView, SoloResults],
  providers: [SoloRun],
  template: `
    @let current = run.phase();
    @switch (current.name) {
      @case ('lobby') {
        <ng-container [ngTemplateOutlet]="lobby()" />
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

  protected readonly lobby = contentChild.required(TemplateRef);

  protected readonly run = inject(SoloRun);

  protected play(): void {
    void this.run.play(this.mode());
  }
}
