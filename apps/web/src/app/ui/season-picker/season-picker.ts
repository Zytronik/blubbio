import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import type { Season } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, spinner } from 'styled-system/recipes';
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
  host: { '[class]': 'root' },
  template: `
    @if (seasons().length > 1) {
      <select
        appMenuSound
        #picker
        aria-label="Season"
        [class]="styles"
        [disabled]="disabled()"
        [attr.aria-busy]="pending() || null"
        (change)="selected.set(+picker.value)"
      >
        @for (season of seasons(); track season.id) {
          <option [value]="season.id" [selected]="season.id === selected()">
            {{ label(season) }}
          </option>
        }
      </select>
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      }
    }
  `,
})
export class SeasonPicker {
  readonly seasons = input.required<Season[]>();
  readonly selected = model.required<number | null>();
  readonly disabled = input(false);
  readonly pending = input(false);

  protected readonly label = seasonLabel;
  protected readonly styles = inputRecipe({ width: 'auto' });
  protected readonly spinnerStyles = spinner();
  protected readonly root = css({ display: 'flex', alignItems: 'center', gap: 'field' });
}
