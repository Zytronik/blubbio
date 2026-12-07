import { ChangeDetectionStrategy, Component } from '@angular/core';
import { defaultVariant } from '@blubbio/shared';
import { SoloScreen } from '../../features/solo-screen/solo-screen';

@Component({
  selector: 'app-highscore-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen],
  template: `
    <app-solo-screen
      mode="highscore"
      [variant]="variant"
      title="Highscore"
      about="Every bubble you clear brings the next level closer: faster, messier, more points."
    />
  `,
})
export class HighscorePage {
  protected readonly variant = defaultVariant('highscore');
}
