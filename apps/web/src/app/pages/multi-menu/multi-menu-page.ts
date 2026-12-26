import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RANKED_FIRST_TO, ROOM_LIMITS } from '@blubbio/shared';
import { Galaxy, type MultiPlace } from '../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { BODIES, REACH, linkPlaceOf } from '../../core/galaxy/sky-map';
import { type MenuPlanet, PlanetMenu } from '../../features/planet-menu/planet-menu';
import { LiveCounts } from './features/live-counts/live-counts';

const about = { label: 'About versus games', path: '/wiki/versus' };

const PLACES: readonly MenuPlanet<MultiPlace>[] = [
  {
    name: 'ranked',
    label: 'Ranked',
    tag: `1v1 · first to ${RANKED_FIRST_TO}`,
    path: '/multi/ranked',
    place: linkPlaceOf(BODIES.ranked.multi, REACH.ranked),
    text: 'Get matched with a player of your skill. Wins and losses move your rank.',
    about,
    go: 'Open Ranked',
  },
  {
    name: 'rooms',
    label: 'Rooms',
    tag: `Up to ${ROOM_LIMITS.players.max} per room`,
    path: '/multi/rooms',
    place: linkPlaceOf(BODIES.rooms.multi, REACH.rooms),
    text: 'Join a room or open your own: versus or a race, with the settings you pick.',
    about,
    go: 'Open Rooms',
  },
];

@Component({
  selector: 'app-multi-menu-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LiveCounts, PlanetMenu],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'styles.fadingOut',
  },
  template: `
    <app-planet-menu
      planet="multiplayer"
      label="Ways to play together"
      picks="place"
      [planets]="places"
      [(picked)]="picked"
    >
      <app-live-counts [place]="picked()" />
    </app-planet-menu>
  `,
})
export class MultiMenuPage {
  private readonly galaxy = inject(Galaxy);

  protected readonly styles = GALAXY_PAGE_STYLES;
  protected readonly places = PLACES;
  protected readonly picked = this.galaxy.pickedPlace;

  constructor() {
    this.galaxy.showWhileOpen('multi');
  }
}
