import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { SoloScreen } from '../../features/solo-screen/solo-screen';
import { SprintLobby } from './features/sprint-lobby/sprint-lobby';

@Component({
  selector: 'app-sprint-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen, SprintLobby],
  host: { '[animate.leave]': 'leaving' },
  template: `
    <app-solo-screen mode="sprint">
      <ng-template><app-sprint-lobby /></ng-template>
    </app-solo-screen>
  `,
})
export class SprintPage {
  protected readonly leaving = GALAXY_PAGE_STYLES.fadingOut;
}
