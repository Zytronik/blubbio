import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject } from '@angular/core';
import { spinner } from 'styled-system/recipes';
import { ReconnectNotice } from '../../ui/reconnect-notice/reconnect-notice';
import { VersusView } from '../../features/versus-view/versus-view';
import { GALAXY_PAGE_STYLES } from '../../core/galaxy/galaxy-page';
import { RankedStore } from '../../core/ranked/ranked.store';
import { MatchService } from '../../core/rooms/match.service';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { awayOpponent } from '../../core/rooms/away-opponent';
import { seriesScore } from '../../core/rooms/series-score';
import { RankedLobby } from './features/ranked-lobby/ranked-lobby';
import { VsScreen } from './features/vs-screen/vs-screen';

@Component({
  selector: 'app-ranked-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RankedLobby, ReconnectNotice, VersusView, VsScreen],
  host: { '[animate.leave]': 'leaving' },
  template: `
    @if (matches.session(); as session) {
      <app-versus-view
        [session]="session"
        [end]="matches.end()"
        [usernames]="matches.usernames()"
        [score]="score()"
        [rounds]="matches.rounds()"
        (left)="forfeit()"
        (closed)="closeMatch()"
      />
      @if (away(); as gone) {
        <app-reconnect-notice [away]="gone" />
      }
    } @else if (vs(); as found) {
      <app-vs-screen [found]="found" />
    } @else if (inMatch()) {
      <span [class]="loading" role="status" aria-label="Joining the match"></span>
    } @else {
      <app-ranked-lobby [animate.leave]="leaving" />
    }
  `,
})
export class RankedPage {
  private readonly ranked = inject(RankedStore);
  protected readonly matches = inject(MatchService);
  private readonly rooms = inject(RoomsStore);

  private readonly room = computed(() => {
    const room = this.rooms.room();
    return room?.ranked ? room : null;
  });
  protected readonly inMatch = computed(() => this.room()?.status === 'playing');
  protected readonly vs = computed(() => {
    const found = this.ranked.found();
    return this.inMatch() && found?.roomId === this.room()?.id ? found : null;
  });
  protected readonly score = computed(() => seriesScore(this.room()));
  protected readonly away = awayOpponent(this.room);

  protected readonly loading = spinner();
  protected readonly leaving = GALAXY_PAGE_STYLES.fadingOut;

  constructor() {
    this.ranked.shownOnPage.set(true);
    void this.ranked.watch();
    inject(DestroyRef).onDestroy(() => {
      this.ranked.shownOnPage.set(false);
      this.ranked.unwatch();
      this.leaveFinishedMatch();
    });
  }

  protected forfeit(): void {
    this.rooms.leave();
  }

  protected closeMatch(): void {
    this.matches.close();
    this.leaveFinishedMatch();
  }

  private leaveFinishedMatch(): void {
    if (this.room()?.status === 'waiting') this.rooms.leave();
  }
}
