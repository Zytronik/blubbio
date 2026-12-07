import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import type { Season } from '@blubbio/shared';
import { input as inputRecipe } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

function seasonLabel({ since, until }: Season): string {
  if (until === null) return `This season (since ${DATE.format(new Date(since))})`;
  return DATE.formatRange(new Date(since), new Date(until));
}

@Component({
  selector: 'app-season-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  template: `
    @if (seasons().length > 1) {
      <select
        appMenuSound
        #picker
        aria-label="Season"
        [class]="styles"
        (change)="selected.set(+picker.value)"
      >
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
  readonly seasons = input.required<Season[]>();
  readonly selected = model.required<number | null>();

  protected readonly label = seasonLabel;
  protected readonly styles = inputRecipe({ width: 'auto' });
}
