import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import type { Season } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { input as inputRecipe, spinner } from 'styled-system/recipes';
import { MenuSound } from '../../../../core/audio/menu-sound';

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
            {{ season.name }}
          </option>
        }
      </select>
      @if (pending()) {
        <span [class]="spinnerStyles" aria-hidden="true"></span>
      }
    } @else if (seasons()[0]; as only) {
      <span [class]="muted">{{ only.name }}</span>
    }
  `,
})
export class SeasonPicker {
  readonly seasons = input.required<Season[]>();
  readonly selected = model.required<number | null>();
  readonly disabled = input(false);
  readonly pending = input(false);

  protected readonly styles = inputRecipe({ width: 'auto' });
  protected readonly spinnerStyles = spinner();
  protected readonly muted = css({ textStyle: 'body.default', layerStyle: 'muted' });
  protected readonly root = css({ display: 'flex', alignItems: 'center', gap: 'field' });
}
