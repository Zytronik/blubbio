import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { SoloScreen } from '../../features/solo-screen/solo-screen';
import { SurvivalLobby } from './features/survival-lobby/survival-lobby';

@Component({
  selector: 'app-survival-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen, SurvivalLobby],
  host: { '[animate.leave]': 'leaving' },
  template: `
    <app-solo-screen mode="survival">
      <ng-template><app-survival-lobby /></ng-template>
    </app-solo-screen>
  `,
})
export class SurvivalPage {
  protected readonly leaving = GALAXY_PAGE_STYLES.fadingOut;
}
