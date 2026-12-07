import { ChangeDetectionStrategy, Component } from '@angular/core';
import { defaultVariant } from '@blubbio/shared';
import { SoloScreen } from '../../features/solo-screen/solo-screen';

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen],
  template: `<app-solo-screen mode="sprint" [variant]="variant" title="Sprint" />`,
})
export class SprintPage {
  protected readonly variant = defaultVariant('sprint');
}
