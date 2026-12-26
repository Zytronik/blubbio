import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { SoloScreen } from '../../features/solo-screen/solo-screen';
import { HighscoreLobby } from './features/highscore-lobby/highscore-lobby';

@Component({
  selector: 'app-highscore-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SoloScreen, HighscoreLobby],
  host: { '[animate.leave]': 'leaving' },
  template: `
    <app-solo-screen mode="highscore">
      <ng-template><app-highscore-lobby /></ng-template>
    </app-solo-screen>
  `,
})
export class HighscorePage {
  protected readonly leaving = GALAXY_PAGE_STYLES.fadingOut;
}
