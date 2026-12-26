import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SoloScreen } from '../../features/solo-screen/solo-screen';

@Component({
  selector: 'app-highscore-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen],
  template: `
    <app-solo-screen
      mode="highscore"
      about="Every bubble you clear brings the next level closer: faster, messier, more points."
    />
  `,
})
export class HighscorePage {}
