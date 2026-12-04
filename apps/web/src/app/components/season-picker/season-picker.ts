import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import type { SprintSeason } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { input as inputRecipe } from 'styled-system/recipes';

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

// The newest is the current one.
function seasonLabel({ since, until }: SprintSeason): string {
  if (until === null) return `This season (since ${DATE.format(new Date(since))})`;
  return DATE.formatRange(new Date(since), new Date(until));
}

// Which sprint season a list shows: one version of the sprint settings. Only there once a change
// started a second one.
@Component({
  selector: 'app-season-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (seasons().length > 1) {
      <select #picker aria-label="Season" [class]="styles" (change)="selected.set(+picker.value)">
        @for (season of seasons(); track season.id) {
          <option [value]="season.id" [selected]="season.id === selected()">
            {{ label(season) }}
          </option>
        }
      </select>
    }
  `,
})
export class SeasonPicker {
  // Newest first
  readonly seasons = input.required<SprintSeason[]>();
  readonly selected = model.required<number | null>();

  protected readonly label = seasonLabel;
  protected readonly styles = cx(inputRecipe(), css({ w: 'auto' }));
}
