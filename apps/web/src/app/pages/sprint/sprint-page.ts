import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SoloScreen } from '../../features/solo-screen/solo-screen';

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen],
  template: `<app-solo-screen mode="sprint" />`,
})
export class SprintPage {}
