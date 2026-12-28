import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import { arrivals } from '../../core/motion/arrivals';

export interface RowsLook {
  planets: number;
  board: string;
  list: string;
  places: readonly string[];
  otherPlaces: string;
  toCome: string;
}

export const TOP = 10;
const ROWS = Array.from({ length: TOP }, (_, index) => index);

@Component({
  selector: 'app-runs-to-come',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'look().board' },
  template: `
    <div [class]="look().list">
      @for (index of rows; track index) {
        <div [class]="look().places[index] ?? look().otherPlaces" [style.--after]="arrival(index)">
          <div [class]="index < look().planets ? styles.planet : look().toCome"></div>
        </div>
      }
    </div>
  `,
})
export class RunsToCome {
  readonly look = input.required<RowsLook>();

  protected readonly rows = ROWS;
  protected readonly arrival = arrivals(() => undefined);
  protected readonly styles = {
    planet: css({
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'sky.line',
    }),
  };
}
