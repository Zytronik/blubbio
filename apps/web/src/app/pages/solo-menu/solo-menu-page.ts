import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SOLO_MODES, type SoloMode } from '@blubbio/shared';
import { Galaxy } from '../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { BODIES, REACH, linkPlaceOf } from '../../core/galaxy/sky-map';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';
import { PlanetMenu } from '../../features/planet-menu/planet-menu';
import { ModeRecords } from './features/mode-records/mode-records';

const TAGS: Readonly<Record<SoloMode, string>> = {
  sprint: '{sprint.clearTarget} bubbles',
  highscore: '{highscore.timeLimit} on the clock',
  survival: 'No refills',
};

@Component({
  selector: 'app-solo-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModeRecords, PlanetMenu],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.fadingOut',
  },
  template: `
    <app-planet-menu
      planet="singleplayer"
      label="Game modes"
      picks="mode"
      [planets]="modes()"
      [(picked)]="picked"
    >
      <app-mode-records [mode]="picked()" />
    </app-planet-menu>
  `,
})
export class SoloMenuPage {
  private readonly galaxy = inject(Galaxy);
  private readonly wiki = inject(WikiSettingsStore);

  protected readonly styles = GALAXY_PAGE_STYLES;
  protected readonly picked = this.galaxy.pickedMode;
  protected readonly modes = computed(() =>
    SOLO_MODES.map((mode) => ({
      name: mode,
      label: GAME_MODE_NAMES[mode],
      tag: this.wiki.fill(TAGS[mode]),
      path: `/solo/${mode}`,
      place: linkPlaceOf(BODIES[mode].solo, REACH[mode]),
      text: this.wiki.fill(wikiPage(mode)?.summary ?? ''),
      about: { label: `About ${GAME_MODE_NAMES[mode]}`, path: `/wiki/${mode}` },
      go: `Play ${GAME_MODE_NAMES[mode]}`,
    })),
  );

  constructor() {
    this.galaxy.showWhileOpen('solo');
    this.wiki.loadMissing();
  }
}
